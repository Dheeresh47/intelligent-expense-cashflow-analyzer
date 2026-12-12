import { MongoMemoryServer } from "mongodb-memory-server";

let mongod;

// Starts one in-memory MongoDB for the whole run; never touches a real database.
export async function setup({ provide }) {
  mongod = await MongoMemoryServer.create();
  provide("mongoUri", mongod.getUri());
}

export async function teardown() {
  await mongod?.stop();
}
