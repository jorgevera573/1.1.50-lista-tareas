import { MongoClient } from "mongodb";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017";
const DB_NAME = "tareas_db";

let cachedClient: MongoClient | null = null;

export async function connectToDatabase() {
  if (cachedClient) {
    return cachedClient.db(DB_NAME);
  }

  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  cachedClient = client;

  return client.db(DB_NAME);
}

export { ObjectId } from "mongodb";
