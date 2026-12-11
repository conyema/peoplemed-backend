import prisma from "../../lib/prisma.js";

export const getUserById = async (userId) => {
    return prisma.user.findUnique({
        where: { id: userId },
        include: { professional: true, recruiter: true },
        omit: { password: true }, // omit the password field from the result
    });
};

export const getUserByEmail = async (email) => {
    return prisma.user.findUnique({
        where: { email },
        include: { professional: true, recruiter: true },
        omit: { password: true }, // omit the password field from the result
    });
};

export const getUserByUsername = async (username) => {
    return prisma.user.findUnique({
        where: { username },
        include: { professional: true, recruiter: true },
        omit: { password: true }, // omit the password field from the result
    });
};

export const getAllUsers = async () => {
    return prisma.user.findMany({
        include: { professional: true, recruiter: true },
        omit: { password: true }, // omit the password field from the result
    });
};
