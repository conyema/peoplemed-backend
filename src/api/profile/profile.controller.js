import Debug from "debug";

import * as profileDao from "./profile.dao.js";

import prisma from "../../lib/prisma.js";

const debug = Debug("app:profile");

/*
export async function getCurrentUser(req, res, next) {
    try {
        const userId = req.user?.id;

        const user = await profileDao.getUserById(userId);

        // Check if the user has either a professional or recruiter profile
        // if (!user)
        if (!user.professional && !user.recruiter) {
            return res.status(404).json({
                success: false,
                message: "User profile not found",
            });
        }

        const profile =
            user.role === "professional" ? user.professional : user.recruiter;
        // debug(user);
        return res.status(200).json({
            success: true,
            message: "User retrieved successfully",
            data: {
                // id: user.id,
                email: user.email,
                username: user.username,
                role: user.role,
                firstName: profile.firstName,
                lastName: profile.lastName,
                ...(user.role === "recruiter"
                    ? {
                          institutionName:
                              user.recruiter?.institutionName ?? "",
                      }
                    : {}),
            },
            error: null,
        });
    } catch (error) {
        debug(error);
        next(error);
    }
}*/

export async function getCurrentUser(req, res, next) {
    try {
        const userId = req.user?.id;
        const isAdmin = req.user?.role === "admin";

        const user = await profileDao.getUserById(userId);

        // Check if the user has either a professional or recruiter profile
        // if (!user.professional && !user.recruiter)
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User profile not found",
            });
        }

        const profile =
            user.role === "professional" ? user.professional : user.recruiter;
        // debug(user);
        return res.status(200).json({
            success: true,
            message: "User retrieved successfully",
            data: {
                // id: user.id,
                email: user.email,
                role: user.role,
                isVerified: user.isEmailVerified,
                firstName: profile?.firstName ?? "",
                lastName: profile?.lastName ?? "",
                country: profile?.country ?? "",
                city: profile?.city ?? "",
                yearsOfExperience: profile?.yearsOfExperience,
                specialization: profile?.specialization ?? "",
                institutionName: profile?.institutionName ?? "",
                institutionType: profile?.institutionType ?? "",
                /*...(user.role === "recruiter"
                    ? {
                          institutionName:
                              user.recruiter?.institutionName ?? "",
                      }
                    : {}),*/
            },
            error: null,
        });
    } catch (error) {
        debug(error);
        next(error);
    }
}

export const getPublicProfile = async (req, res, next) => {
    try {
        const userName = req.params?.id;

        const user = await profileDao.getUserByUsername(userName);

        if (!user.professional && !user.recruiter) {
            return res.status(404).json({
                success: false,
                message: "User profile not found",
            });
        }

        const profile =
            user.role === "professional" ? user.professional : user.recruiter;
        // debug(user);
        return res.status(200).json({
            success: true,
            message: "User retrieved successfully",
            // data: { ...profile },¨
            data: {
                email: user.email,
                role: user.role,
                username: user.username,
                firstName: profile?.firstName ?? "",
                lastName: profile?.lastName ?? "",
                country: profile?.country ?? "",
                city: profile?.city ?? "",
                yearsOfExperience: profile?.yearsOfExperience,
                isVerified: user.isEmailVerified,
                specialization: profile?.specialization ?? "",
                institutionName: profile?.institutionName ?? "",
                institutionType: profile?.institutionType ?? "",
            },
            error: null,
        });
    } catch (error) {
        debug(error);
        next(error);
    }
};

export const updateRecruiter = async (req, res) => {
    try {
        const profileId = req.user?.profileId;
        debug(req.body);

        const updateduser = await prisma.recruiter.update({
            where: { id: profileId },
            data: req.body,
        });

        return res
            .status(200)
            .json({ message: "user updated successfully.", user: updateduser });
    } catch (error) {
        debug("Error updating user:", error);
        return res
            .status(500)
            .json({ message: "Failed to update user.", error: error.message });
    }
};

export const updateProfessional = async (req, res) => {
    try {
        const profileId = req.user?.profileId;

        /*const userId = req.user?.id;

        const professional = await prisma.professional.findUnique({
            where: { userId },
        });

        const existinguser = await prisma.user.findUnique({
            where: { id: userId },
        });

        if (!existinguser || existinguser.professionalId !== professional?.id) {
            return res
                .status(403)
                .json({ message: "Unauthorized or user not found." });
        }*/

        // debug("data: ", req.body);

        const updateduser = await prisma.professional.update({
            where: { id: profileId },
            data: req.body,
        });

        return res
            .status(200)
            .json({ message: "user updated successfully.", user: updateduser });
    } catch (error) {
        debug("Error updating user:", error);
        return res
            .status(500)
            .json({ message: "Failed to update user.", error: error.message });
    }
};
