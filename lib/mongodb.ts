import { Db, MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI?.trim().replace(/^["']|["']$/g, '');
const dbName = process.env.MONGODB_DB || 'employee_management';

if (!uri) {
  throw new Error('MONGODB_URI is not configured');
}

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

declare global {
  var mongoClientPromise: Promise<MongoClient> | undefined;
}

if (process.env.NODE_ENV === 'development') {
  clientPromise = global.mongoClientPromise ?? (global.mongoClientPromise = new MongoClient(uri).connect());
} else {
  client = new MongoClient(uri);
  clientPromise = client.connect();
}

export async function getDatabase(): Promise<Db> {
  const mongoClient = await clientPromise;
  return mongoClient.db(dbName);
}
