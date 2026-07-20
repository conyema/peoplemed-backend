import express from "express";
import dotenv from "dotenv";

const app = express();

dotenv.config();

const PORT = process.env.PORT || 5000;

app.get("/", (req, res) => {
    res.status(200).send(
        "Hello there! Welcome to the PeopleMed backend server.",
    );
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
