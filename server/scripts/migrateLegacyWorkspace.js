import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../src/config/database.js";

const TARGET_WORKSPACE_NAME = "RankAI Workspace";

const id = (value) => value?.toString() || null;

async function run() {
try {
console.log("n========== RANKAI WORKSPACE CHECK ==========n");
console.log("Mode: READ-ONLY DRY RUN");
console.log("Database changes: DISABLEDn");

await connectDB();

const db = mongoose.connection.db;

if (!db) {
throw new Error("MongoDB connection unavailable.");
}

const workspaces = await db.collection("workspaces")
.find({})
.project({ name: 1, owner: 1 })
.toArray();

const businesses = await db.collection("businesses")
.find({})
.project({ name: 1, workspaceId: 1 })
.toArray();

const scans = await db.collection("scans")
.find({})
.project({ businessId: 1, workspaceId: 1, status: 1 })
.toArray();

console.log("===== WORKSPACES =====");

for (const workspace of workspaces) {
console.log({
id: id(workspace._id),
name: workspace.name,
owner: id(workspace.owner),
});
}

const targets = workspaces.filter(
(w) => w.name === TARGET_WORKSPACE_NAME
);

console.log("nTarget workspace matches:", targets.length);

if (targets.length !== 1) {
console.log("STOP: Expected exactly one target workspace.");
return;
}

const targetId = id(targets[0]._id);

const businessMap = new Map(
businesses.map((b) => [id(b._id), b])
);

const unassignedBusinesses = businesses.filter(
(b) => !b.workspaceId
);

const otherWorkspaceBusinesses = businesses.filter(
(b) => b.workspaceId && id(b.workspaceId) !== targetId
);

const eligibleScans = [];
const orphanScans = [];
const conflictingScans = [];

for (const scan of scans) {
const business = businessMap.get(id(scan.businessId));

if (scan.workspaceId) {
if (id(scan.workspaceId) !== targetId) {
conflictingScans.push(scan);
}
continue;
}

if (business && id(business.workspaceId) === targetId) {
eligibleScans.push(scan);
} else {
orphanScans.push(scan);
}
}

console.log("n===== SUMMARY =====");
console.log("Target workspace ID:", targetId);
console.log("Total businesses:", businesses.length);
console.log("Unassigned businesses:", unassignedBusinesses.length);
console.log("Businesses in other workspaces:", otherWorkspaceBusinesses.length);
console.log("Total scans:", scans.length);
console.log("Eligible scans:", eligibleScans.length);
console.log("Orphan scans:", orphanScans.length);
console.log("Conflicting scans:", conflictingScans.length);

console.log("n===== CONFLICTING SCANS =====");

for (const scan of conflictingScans) {
console.log({
scanId: id(scan._id),
businessId: id(scan.businessId),
workspaceId: id(scan.workspaceId),
});
}

console.log("n===== ORPHAN SCANS =====");

for (const scan of orphanScans) {
console.log({
scanId: id(scan._id),
businessId: id(scan.businessId),
});
}

console.log("nDatabase modified: NO");
console.log("n========== CHECK COMPLETE ==========");
} catch (error) {
console.error("nCHECK FAILED:", error);
process.exitCode = 1;
} finally {
await mongoose.disconnect().catch(() => {});
}
}

run();