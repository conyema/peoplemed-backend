import prisma from "../../lib/prisma.js";

export const getAllProfessionals = async ({ page = 1, limit = 20 }) => {
    const skip = (page - 1) * limit;
    const take = limit;

    const [professionals, total] = await Promise.all([
        prisma.professional.findMany({
            skip,
            take,
            // orderBy: { createdAt: "desc" },
            include: {
                user: {
                    select: {
                        // id: true,
                        // email: true,
                        username: true,
                        role: true,
                        isEmailVerified: true,
                        createdAt: true,
                    },
                },
                experiences: {
                    orderBy: { startDate: "desc" },
                },
            },
        }),
        prisma.professional.count(),
    ]);

    return {
        professionals,
        total,
        page,
        limit,
        pageCount: Math.ceil(total / limit),
    };
};

export const getProfessionalExperience = async (professionalId) => {
    return prisma.professionalExperience.findMany({
        where: { professionalId },
        orderBy: { startDate: "desc" },
    });
};

export const getAllJobs = async ({ page = 1, limit = 20 }) => {
    const skip = (page - 1) * limit;
    const take = limit;

    const [jobs, total] = await Promise.all([
        prisma.job.findMany({
            skip,
            take,
            orderBy: { createdAt: "desc" },
            include: {
                recruiter: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        institutionName: true,
                        institutionType: true,
                        country: true,
                        city: true,
                        isVerified: true,
                        user: {
                            select: { email: true, username: true },
                        },
                    },
                },
                _count: {
                    select: { applications: true },
                },
            },
        }),
        prisma.job.count(),
    ]);

    return { jobs, total, page, limit, pageCount: Math.ceil(total / limit) };
};
