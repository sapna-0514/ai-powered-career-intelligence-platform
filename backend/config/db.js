
const mongoose = require("mongoose");

let mongodInstance = null;

async function autoSeedDefaults() {
    try {
        const Career = require("../models/Career");
        const careerCount = await Career.countDocuments();
        if (careerCount === 0) {
            const careers = require("../data/careers");
            for (const career of careers) {
                await Career.findOneAndUpdate({ title: career.title }, career, { upsert: true });
            }
            console.log(`Auto-seeded ${careers.length} default careers.`);
        }

        const InterviewQuestion = require("../models/InterviewQuestion");
        const questionCount = await InterviewQuestion.countDocuments();
        if (questionCount === 0) {
            const { questions } = require("../data/interviewQuestions");
            const ops = questions.map((q) => ({
                updateOne: {
                    filter: { question: q.question },
                    update: { $set: { ...q, active: true } },
                    upsert: true,
                },
            }));
            await InterviewQuestion.bulkWrite(ops);
            console.log(`Auto-seeded ${questions.length} default interview questions.`);
        }

        const PlacementDrive = require("../models/PlacementDrive");
        const driveCount = await PlacementDrive.countDocuments();
        if (driveCount === 0) {
            const { buildDrives } = require("../data/placementDrives");
            const drives = buildDrives();
            const driveOps = drives.map((d) => ({
                updateOne: {
                    filter: { company: d.company, role: d.role },
                    update: { $set: d },
                    upsert: true,
                },
            }));
            await PlacementDrive.bulkWrite(driveOps);
            console.log(`Auto-seeded ${drives.length} default placement drives.`);
        }
    } catch (seedErr) {
        console.warn("Auto-seeding check warning:", seedErr.message);
    }
}

const connectDB = async () => {
    const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/careerinfinity";
    try {
        await mongoose.connect(uri, { serverSelectionTimeoutMS: 2500 });
        console.log("MongoDB Connected Successfully to:", uri);
        await autoSeedDefaults();
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
            console.warn(`Local MongoDB at ${uri} was not reachable (${error.message}).`);
            console.log("Starting in-memory MongoDB server for development...");
            try {
                const { MongoMemoryServer } = require("mongodb-memory-server");
                mongodInstance = await MongoMemoryServer.create();
                const memUri = mongodInstance.getUri();
                await mongoose.connect(memUri);
                console.log("In-Memory MongoDB Connected Successfully at:", memUri);

                await autoSeedDefaults();
                return;
            } catch (memError) {
                console.error("Failed to start in-memory MongoDB:", memError.message);
            }
        }
        console.error("MongoDB Connection Error:", error.message);
        process.exit(1);
    }
};

module.exports = connectDB;
