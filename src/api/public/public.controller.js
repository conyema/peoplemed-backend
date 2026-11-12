import Debug from "debug";

// import * as profileDao from "./public.dao.js";

import client from "../../lib/config/mongo.js";
import { title } from "process";

const debug = Debug("app:public");

/*
export async function runStableAPIConnect() {
  try {
    // Connect the client to the server (optional starting in v4.7)
    await client.connect();

    // Send a ping to confirm a successful connection
    const result = await client.db('admin').command({ ping: 1 });
    console.log(
      'Pinged your deployment. You successfully connected to MongoDB!'
    );
    return result;
  } finally {
    // Ensures that the client will close when you finish/error
    await client.close();
  }
}
runStableAPIConnect().catch(console.dir);
*/

export async function getPublicJobs(req, res, next) {
    try {
        const { search = "", page = 1, limit = 20 } = req.query;

        const take = Number(limit);
        const currentPage = Number(page);
        const skip = (currentPage - 1) * take;

        // Connect the client to the server
        await client.connect();

        const db = client.db("peoplemed");

        const queryFilter = {
            // status: "active"
            job_title: { $regex: search, $options: "i" },
        };

        const projections = {
            _id: 0,
            job_id: 1,
            employer_name: 1,
            //"first_seen_at": 1,
            job_apply_link: 1,
            job_city: 1,
            job_country: 1,
            //"job_description": 1,
            job_employment_type: 1,
            job_is_remote: 1,
            //"job_location": 1,
            job_max_salary: 1,
            job_min_salary: 1,
            job_posted_at: 1,
            //"job_publisher": 1,
            job_salary_currency: 1,
            job_salary_period: 1,
            //"job_state": 1,
            job_title: 1,
            //"last_seen_at": 1,
            //"search_city": 1,
            //"search_country": 1,
            search_role: 1,
        };

        // Fetch all active jobs from the jobs collection
        const jobs = await db
            .collection("job_board")
            .find(queryFilter, {
                projection: projections,
            })
            .sort({ createdAt: -1 })
            //.skip(skip)
            //.limit(take)
            .toArray();

        debug(jobs);

        return res.status(200).json({
            success: true,
            data: {
                jobs,
                pagination: {
                    page: currentPage,
                    pageSize: take,
                    // pageCount: Math.ceil(total / take),
                    // total,
                },
            },
        });
    } catch (error) {
        debug("Failed to fetch jobs from MongoDB:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve jobs",
        });
    } finally {
        await client.close();
    }
}
