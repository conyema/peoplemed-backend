import Debug from "debug";
import prisma from "../../lib/prisma.js";
import { success } from "zod";
import { error } from "node:console";

const debug = Debug("app:jobs");

// ============================================================
// RECRUITER CONTROLLERS
// ============================================================

export const createJob = async (req, res) => {
    try {
        // const { status, aiMatchingEnabled, ...bodyData } = req.body;
        const { status, ...bodyData } = req.body;
        const profileId = req.user.profileId;

        const isPublishing = status === "active";

        const job = await prisma.job.create({
            data: {
                ...bodyData,
                status,
                // aiMatchingEnabled: false,
                recruiterId: profileId,
                publishedAt: isPublishing ? new Date() : null,
            },
        });

        return res.status(201).json({
            success: true,
            message: "Job created successfully.",
            data: { ...job },
            error: null,
        });
    } catch (error) {
        debug(error);
        return res
            .status(500)
            .json({ message: "Failed to create job.", error: error.message });
    }
};

export const updateJob = async (req, res) => {
    try {
        const { jobId } = req.params;

        const recruiter = await prisma.recruiter.findUnique({
            where: { userId: req.user?.id },
        });

        const existingJob = await prisma.job.findUnique({
            where: { id: jobId },
        });
        if (!existingJob || existingJob.recruiterId !== recruiter?.id) {
            return res
                .status(403)
                .json({ message: "Unauthorized or job not found." });
        }

        const updatedJob = await prisma.job.update({
            where: { id: jobId },
            data: req.body,
        });

        return res
            .status(200)
            .json({ message: "Job updated successfully.", job: updatedJob });
    } catch (error) {
        return res
            .status(500)
            .json({ message: "Failed to update job.", error: error.message });
    }
};

export const publishJob = async (req, res) => {
    try {
        const { jobId } = req.params;
        const profileId = req.user.profileId;

        const job = await prisma.job.findUnique({ where: { id: jobId } });
        if (!job || job.recruiterId !== profileId) {
            return res
                .status(403)
                .json({ message: "Unauthorized or job not found." });
        }

        const updatedJob = await prisma.job.update({
            where: { id: jobId },
            data: {
                status: "active",
                publishedAt: new Date(),
            },
        });

        return res.status(200).json({
            success: true,
            message: "Job published successfully.",
            data: updatedJob,
        });
    } catch (error) {
        debug(error);
        return res.status(500).json({ message: "Failed to publish job." });
    }
};

export const closeJob = async (req, res) => {
    try {
        const { jobId } = req.params;
        const profileId = req.user.profileId;

        const recruiter = await prisma.recruiter.findUnique({
            where: { userId: req.user?.id },
        });

        const job = await prisma.job.findUnique({ where: { id: jobId } });
        if (!job || job.recruiterId !== profileId) {
            return res
                .status(403)
                .json({ message: "Unauthorized or job not found." });
        }

        if (job.status !== "active") {
            return res.status(409).json({
                message: `Job cannot be closed because it is currently ${job.status}`,
            });
        }

        const updatedJob = await prisma.job.update({
            where: { id: jobId },
            data: {
                status: "closed",
                closedAt: new Date(),
            },
        });

        return res.status(200).json({
            success: true,
            message: "Job closed successfully.",
            data: updatedJob,
        });
    } catch (error) {
        debug(error);
        return res.status(500).json({ message: "Failed to close job." });
    }
};

export const toggleAiMatching = async (req, res) => {
    try {
        const { jobId } = req.params;
        const { enabled } = req.body;

        const recruiter = await prisma.recruiter.findUnique({
            where: { userId: req.user?.id },
        });

        const job = await prisma.job.findUnique({ where: { id: jobId } });
        if (!job || job.recruiterId !== recruiter?.id) {
            return res
                .status(403)
                .json({ message: "Unauthorized or job not found." });
        }

        const updatedJob = await prisma.job.update({
            where: { id: jobId },
            data: { aiMatchingEnabled: enabled },
        });

        return res.status(200).json({
            message: `AI Matching ${enabled ? "enabled" : "disabled"} for job.`,
            job: updatedJob,
        });
    } catch (error) {
        return res
            .status(500)
            .json({ message: "Failed to toggle AI matching." });
    }
};

export const getJobApplicants = async (req, res) => {
    try {
        const { jobId } = req.params;

        const recruiter = await prisma.recruiter.findUnique({
            where: { userId: req.user?.id },
        });

        const job = await prisma.job.findUnique({
            where: { id: jobId },
            include: {
                applications: {
                    include: {
                        professional: {
                            select: {
                                id: true,
                                firstName: true,
                                lastName: true,
                                specialization: true,
                                yearsOfExperience: true,
                                location: true,
                                verificationStatus: true,
                                user: {
                                    select: { email: true, username: true },
                                },
                                experiences: true,
                            },
                            /* TODO: use include or select
                            include: {
                                experiences: {
                                    orderBy: {
                                        startDate: "desc",
                                    },
                                },
                            },*/
                        },
                    },
                },
            },
        });

        if (!job || job.recruiterId !== recruiter?.id) {
            return res
                .status(403)
                .json({ message: "Unauthorized or job not found." });
        }

        return res.status(200).json({
            success: true,
            message: "Applicants retrieved successfully.",
            data: {
                applications: job.applications,
            },
        });
    } catch (error) {
        debug(error);
        return res
            .status(500)
            .json({ message: "Failed to retrieve applicants." });
    }
};

export const getMatchedCandidates = async (req, res) => {
    try {
        const { jobId } = req.params;

        const recruiter = await prisma.recruiter.findUnique({
            where: { userId: req.user?.id },
        });

        const job = await prisma.job.findUnique({ where: { id: jobId } });
        if (!job || job.recruiterId !== recruiter?.id) {
            return res
                .status(403)
                .json({ message: "Unauthorized or job not found." });
        }

        if (!job.aiMatchingEnabled) {
            return res.status(400).json({
                message: "AI matching is disabled for this job post.",
            });
        }

        const matches = await prisma.jobMatch.findMany({
            where: { jobId },
            include: {
                professional: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        specialization: true,
                        yearsOfExperience: true,
                        location: true,
                        verificationStatus: true,
                    },
                },
            },
            orderBy: { score: "desc" },
        });

        return res.status(200).json({ matches });
    } catch (error) {
        return res
            .status(500)
            .json({ message: "Failed to retrieve matched candidates." });
    }
};

const allowedTransitions = {
    submitted: ["reviewing", "rejected"],
    reviewing: ["shortlisted", "rejected"],
    shortlisted: ["hired", "rejected"],
    hired: [],
    rejected: [],
    withdrawn: [],
};

export async function updateApplicationStatus(req, res) {
    const { applicationId } = req.params;
    const { status } = req.body;

    debug(`Updating application ${applicationId} to status: ${status}`);
    debug(req.user);
    const profileId = req.user.profileId;

    const application = await prisma.jobApplication.findUnique({
        where: {
            id: applicationId,
        },
        include: {
            job: {
                select: {
                    id: true,
                    recruiterId: true,
                    jobTitle: true,
                },
            },
        },
    });

    if (!application) {
        return res.status(404).json({
            message: "Application not found",
        });
    }

    if (application.job.recruiterId !== profileId) {
        return res.status(403).json({
            message: "You are not authorized to manage this application",
        });
    }

    const allowedStatuses = allowedTransitions[application.status] ?? [];

    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
            message: `Application cannot be changed from ${application.status} to ${status}`,
        });
    }

    const updatedApplication = await prisma.jobApplication.update({
        where: {
            id: applicationId,
        },
        data: {
            status,
        },
        select: {
            id: true,
            jobId: true,
            professionalId: true,
            status: true,
            createdAt: true,
            updatedAt: true,
        },
    });

    return res.status(200).json({
        success: true,
        // message: `Application cannot be changed from ${application.status} to ${status}`,
        message: "Application status updated successfully",
        data: updatedApplication,
    });
}

export async function getRecruiterJobs(req, res) {
    const jobs = await prisma.job.findMany({
        where: {
            recruiterId: req.user.profileId,
        },
        orderBy: {
            createdAt: "desc",
        },
        include: {
            _count: {
                select: {
                    applications: true,
                },
            },
            applications: {
                select: {
                    status: true,
                },
            },
        },
    });

    const data = jobs.map((job) => {
        const counts = {
            total: job._count.applications,
            submitted: 0,
            reviewing: 0,
            shortlisted: 0,
            hired: 0,
            rejected: 0,
        };

        for (const application of job.applications) {
            if (application.status in counts) {
                counts[application.status] += 1;
            }
        }

        return {
            id: job.id,
            jobTitle: job.jobTitle,
            status: job.status,
            state: job.state,
            jobType: job.jobType,
            workArrangement: job.workArrangement,
            requiredExperience: job.requiredExperience,
            applicationDeadline: job.applicationDeadline,
            publishedAt: job.publishedAt,
            createdAt: job.createdAt,
            applicantCounts: counts,
        };
    });

    return res.status(200).json({
        success: true,
        message: "Recruiter jobs retrieved successfully",
        data,
    });
}
// ============================================================
// PROFESSIONAL CONTROLLERS (Mostly)
// ============================================================

/**
 * @desc    Browse & search all active jobs (Filters & Pagination)
 * @route   GET /api/v1/jobs
 * @access  Private (Professional)
 */
export const getJobs = async (req, res) => {
    try {
        const {
            title,
            state,
            jobType,
            workArrangement,
            educationRequirements,
            search,
            page = 1,
            limit = 20,
        } = req.query;

        const take = Number(limit);
        const currentPage = Number(page);
        const skip = (currentPage - 1) * take;

        const andConditions = [];

        // Handle general search query across String & Enum fields
        if (search) {
            const searchConditions = [
                { jobTitle: { contains: search, mode: "insensitive" } },
                { state: { contains: search, mode: "insensitive" } },
                // { jobType: { equals: search.toLowerCase() } },
            ];

            andConditions.push({ OR: searchConditions });
        }

        // Handle optional direct filters
        if (title)
            andConditions.push({
                jobTitle: { contains: title, mode: "insensitive" },
            });
        if (state)
            andConditions.push({
                state: { contains: state, mode: "insensitive" },
            });
        if (jobType) andConditions.push({ jobType });
        if (workArrangement) andConditions.push({ workArrangement });
        if (educationRequirements)
            andConditions.push({ educationRequirements });

        const whereClause = {
            status: "active",
            AND: andConditions,
        };

        const [jobs, total] = await Promise.all([
            prisma.job.findMany({
                where: whereClause,
                include: {
                    recruiter: {
                        select: {
                            institutionName: true,
                            institutionType: true,
                            location: true,
                            isVerified: true,
                        },
                    },
                },
                orderBy: { createdAt: "desc" },
                skip,
                take,
            }),
            prisma.job.count({ where: whereClause }),
        ]);

        return res.status(200).json({
            success: true,
            message: "Jobs fetch successful",
            data: {
                jobs,
                pagination: {
                    page: currentPage,
                    pageSize: take,
                    pageCount: Math.ceil(total / take),
                    total,
                },
            },
            error: null,
        });
    } catch (error) {
        debug(error);
        return res.status(500).json({ message: "Failed to fetch jobs." });
    }
};

/**
 * @desc    Get tailored job recommendations based on professional profile (& later AI matches)
 * @route   GET /api/v1/jobs/recommended
 * @access  Private (Professional)
 */
export const getRecommendedJobs = async (req, res) => {
    try {
        const { page = 1, limit = 20 } = req.query;
        const take = Number(limit);
        const currentPage = Number(page);
        const skip = (currentPage - 1) * take;

        const professional = await prisma.professional.findUnique({
            where: { userId: req.user?.id },
        });

        if (!professional) {
            return res
                .status(404)
                .json({ message: "Professional profile not found." });
        }

        // Build matching query conditions
        const matchConditions = [];

        if (professional.location) {
            matchConditions.push({
                state: { equals: professional.location, mode: "insensitive" },
            });
        }
        if (professional.specialization) {
            matchConditions.push({
                jobTitle: {
                    contains: professional.specialization,
                    mode: "insensitive",
                },
            });
        }

        const whereClause = {
            status: "active",
            ...(matchConditions.length > 0 && { OR: matchConditions }),
        };

        const [jobs, total] = await Promise.all([
            prisma.job.findMany({
                where: whereClause,
                include: {
                    recruiter: {
                        select: {
                            institutionName: true,
                            institutionType: true,
                            location: true,
                            isVerified: true,
                        },
                    },
                },
                orderBy: { createdAt: "desc" },
                skip,
                take,
            }),
            prisma.job.count({ where: whereClause }),
        ]);

        debug("pro", jobs, total);

        return res.status(200).json({
            success: true,
            message: "",
            data: {
                jobs,
                pagination: {
                    page: currentPage,
                    pageSize: take,
                    pageCount: Math.ceil(total / take),
                    total,
                },
            },
            error: null,
        });
    } catch (error) {
        return res
            .status(500)
            .json({ message: "Failed to fetch recommended jobs." });
    }
};

export const getJobById = async (req, res) => {
    try {
        const { jobId } = req.params;
        const isProfessional = req?.user?.role;

        const job = await prisma.job.findUnique({
            where: { id: jobId },
            include: {
                recruiter: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        institutionName: true,
                        institutionType: true,
                        location: true,
                        isVerified: true,
                    },
                },
            },
        });

        if (!job) {
            return res.status(404).json({ message: "Job position not found." });
        }

        const application = isProfessional
            ? await prisma.jobApplication.findUnique({
                  where: {
                      jobId_professionalId: {
                          jobId,
                          professionalId: req.user.profileId,
                      },
                  },
                  select: {
                      id: true,
                      status: true,
                      createdAt: true,
                  },
              })
            : null;

        return res.status(200).json({
            success: true,
            message: "Succefully fetched job",
            data: {
                job,
                application,
            },
        });
    } catch (error) {
        return res
            .status(500)
            .json({ message: "Failed to retrieve job details." });
    }
};

export const applyToJob = async (req, res) => {
    try {
        const { jobId } = req.params;

        const job = await prisma.job.findUnique({ where: { id: jobId } });
        if (!job || job.status !== "active") {
            return res.status(400).json({
                message: "This job post is no longer accepting applications.",
            });
        }

        const existingApplication = await prisma.jobApplication.findUnique({
            where: {
                jobId_professionalId: {
                    jobId,
                    professionalId: req.user.profileId,
                },
            },
        });

        if (existingApplication) {
            return res
                .status(409)
                .json({ message: "You have already applied for this job." });
        }

        const application = await prisma.jobApplication.create({
            data: {
                jobId,
                professionalId: req.user.profileId,
                status: "submitted",
            },
        });

        return res.status(201).json({
            message: "Application submitted successfully.",
            application,
        });
    } catch (error) {
        debug("dsdsf", error);
        return res
            .status(500)
            .json({ message: "Failed to submit application." });
    }
};
