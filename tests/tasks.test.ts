import {
  afterEach,
  beforeEach,
  expect,
  test,
  vi,
} from "vitest";
import { ObjectId } from "mongodb";
import { NextRequest } from "next/server";
import { GET, POST } from "@/app/api/tasks/route";
import { PUT, DELETE } from "@/app/api/tasks/[id]/route";

const mocks = vi.hoisted(() => ({
  connect: vi.fn(),
  collection: vi.fn(),
  find: vi.fn(),
  toArray: vi.fn(),
  insertOne: vi.fn(),
  findOneAndUpdate: vi.fn(),
  deleteOne: vi.fn(),
}));

vi.mock("@/lib/db", async () => {
  const { ObjectId } = await import("mongodb");

  return {
    ObjectId,
    connectToDatabase: mocks.connect,
  };
});

const id = "507f1f77bcf86cd799439011";

function context(taskId = id) {
  return { params: Promise.resolve({ id: taskId }) };
}

function request(method: string, body?: string) {
  return new NextRequest(`http://localhost/api/tasks/${id}`, {
    method,
    ...(body === undefined
      ? {}
      : {
          headers: { "Content-Type": "application/json" },
          body,
        }),
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});

  mocks.connect.mockResolvedValue({
    collection: mocks.collection,
  });

  mocks.collection.mockReturnValue({
    find: mocks.find,
    insertOne: mocks.insertOne,
    findOneAndUpdate: mocks.findOneAndUpdate,
    deleteOne: mocks.deleteOne,
  });

  mocks.find.mockReturnValue({ toArray: mocks.toArray });
});

afterEach(() => {
  vi.restoreAllMocks();
});

test("GET devuelve las tareas con identificadores de texto", async () => {
  mocks.toArray.mockResolvedValue([
    { _id: new ObjectId(id), title: "Prueba", completed: false },
  ]);

  const response = await GET();

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual([
    { _id: id, title: "Prueba", completed: false },
  ]);
});

test.each([
  "{",
  "null",
  "[]",
  '"texto"',
  "{}",
  '{"title":123}',
  '{"title":"   "}',
])("POST rechaza datos incorrectos: %s", async (body) => {
  const response = await POST(request("POST", body));

  expect(response.status).toBe(400);
  expect(mocks.connect).not.toHaveBeenCalled();
  expect(mocks.insertOne).not.toHaveBeenCalled();
});

test("POST recorta el título y crea una tarea pendiente", async () => {
  mocks.insertOne.mockResolvedValue({
    insertedId: new ObjectId(id),
  });

  const response = await POST(
    request("POST", '{"title":"  Estudiar  "}')
  );

  expect(response.status).toBe(201);
  expect(mocks.insertOne).toHaveBeenCalledWith({
    title: "Estudiar",
    completed: false,
    createdAt: expect.any(Date),
  });
  expect(await response.json()).toMatchObject({
    _id: id,
    title: "Estudiar",
    completed: false,
  });
});

test.each([
  "{",
  "null",
  "[]",
  "{}",
  '{"title":123}',
  '{"title":"   "}',
  '{"completed":"false"}',
])("PUT rechaza datos incorrectos: %s", async (body) => {
  const response = await PUT(request("PUT", body), context());

  expect(response.status).toBe(400);
  expect(mocks.connect).not.toHaveBeenCalled();
  expect(mocks.findOneAndUpdate).not.toHaveBeenCalled();
});

test("PUT permite establecer completed en false", async () => {
  mocks.findOneAndUpdate.mockResolvedValue({
    _id: new ObjectId(id),
    title: "Estudiar",
    completed: false,
  });

  const response = await PUT(
    request("PUT", '{"completed":false}'),
    context()
  );

  expect(response.status).toBe(200);
  expect(mocks.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: new ObjectId(id) },
    { $set: { completed: false } },
    { returnDocument: "after" }
  );
});

test("PUT devuelve 404 si la tarea no existe", async () => {
  mocks.findOneAndUpdate.mockResolvedValue(null);

  const response = await PUT(
    request("PUT", '{"title":"Prueba"}'),
    context()
  );

  expect(response.status).toBe(404);
});

test("PUT rechaza un identificador inválido", async () => {
  const response = await PUT(
    request("PUT", '{"title":"Prueba"}'),
    context("incorrecto")
  );

  expect(response.status).toBe(400);
  expect(mocks.connect).not.toHaveBeenCalled();
});

test("DELETE rechaza un identificador inválido", async () => {
  const response = await DELETE(
    request("DELETE"),
    context("incorrecto")
  );

  expect(response.status).toBe(400);
  expect(mocks.connect).not.toHaveBeenCalled();
});

test("DELETE devuelve 404 si la tarea no existe", async () => {
  mocks.deleteOne.mockResolvedValue({ deletedCount: 0 });

  const response = await DELETE(request("DELETE"), context());

  expect(response.status).toBe(404);
});

test("DELETE elimina la tarea indicada", async () => {
  mocks.deleteOne.mockResolvedValue({ deletedCount: 1 });

  const response = await DELETE(request("DELETE"), context());

  expect(response.status).toBe(200);
  expect(mocks.deleteOne).toHaveBeenCalledWith({
    _id: new ObjectId(id),
  });
  expect(await response.json()).toEqual({ success: true });
});

test("POST devuelve 500 cuando falla MongoDB", async () => {
  mocks.connect.mockRejectedValue(new Error("MongoDB unavailable"));

  const response = await POST(
    request("POST", '{"title":"Prueba"}')
  );

  expect(response.status).toBe(500);
  expect(mocks.insertOne).not.toHaveBeenCalled();
});