import prisma from "../../lib/prisma.js";

export const getUserById = async (userId) => {
    return prisma.user.findUnique({
        where: { id: userId },
        // include: { professional: true, recruiter: true }
    });
};

export const getUserByEmail = async (email) => {
    return prisma.user.findUnique({
        where: { email },
        // include: { professional: true, recruiter: true }
    });
};

export const createUser = async (userData) => {
    return prisma.user.create({
        data: userData,
    });
};

export const createUserWithProfile = async (userData, profileData) => {
    // Use a DB transaction to create user and profile atomically
    return prisma.$transaction(async (tx) => {
        const newUser = await tx.user.create({
            data: userData,
        });

        if (userData.role === "professional") {
            await tx.professional.create({
                data: {
                    userId: newUser.id,
                    ...profileData, // Include the rest of the profile data
                },
            });
        } else if (userData.role === "recruiter") {
            await tx.recruiter.create({
                data: {
                    userId: newUser.id,
                    ...profileData, // Include the rest of the profile data
                },
            });
        }
        return newUser;
    });
};
