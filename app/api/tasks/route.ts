import { connectToDatabase } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  try {
    const db = await connectToDatabase();
    const tasks = await db.collection("tasks").find().toArray();

    return NextResponse.json(
      tasks.map((task) => ({
        ...task,
        _id: task._id.toString(),
      }))
    );
  } catch (error) {
    console.error("Error fetching tasks:", error);

    return NextResponse.json(
      { error: "Failed to fetch tasks" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "El cuerpo debe contener JSON válido" },
        { status: 400 }
      );
    }

    if (
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { error: "El cuerpo debe ser un objeto JSON" },
        { status: 400 }
      );
    }

    const payload = body as Record<string, unknown>;
    const { title } = payload;

    if (typeof title !== "string" || title.trim() === "") {
      return NextResponse.json(
        { error: "Title is required" },
        { status: 400 }
      );
    }

    const db = await connectToDatabase();
    const newTask = {
      title: title.trim(),
      completed: false,
      createdAt: new Date(),
    };

    const result = await db.collection("tasks").insertOne(newTask);

    return NextResponse.json(
      {
        ...newTask,
        _id: result.insertedId.toString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating task:", error);

    return NextResponse.json(
      { error: "Failed to create task" },
      { status: 500 }
    );
  }
}