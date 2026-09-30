import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Debug from "debug";
import * as authDao from "./auth.dao.js";
import { generateUniqueUsername } from "../../lib/util.js";

const debug = Debug("app:auth");

export const register = async (req, res, next) => {
    const {
        email,
        password,
        //firstName = "",
        //lastName = "",
        role,
        ...profileData
    } = req.body;

    // debug("Request Body: %o", req.body);

    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: "Email and password are required.",
        });
    }

    try {
        const existingUser = await authDao.getUserByEmail(email);

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "User with this email already exists.",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const username = await generateUniqueUsername(
            profileData?.firstName,
            profileData?.lastName,
            email,
        );
        const userData = {
            email,
            password: hashedPassword,
            role,
            username,
        };

        const newUser = await authDao.createUserWithProfile(
            userData,
            profileData,
        );

        // const { password: _pw, ...safeUser } = newUser;
        // return res.status(201).json({ token, user: safeUser });

        return res.status(201).json({
            success: true,
            message: "User registration successful.",
            data: {
                userId: newUser.id,
                role: newUser.role,
            },
        });
    } catch (error) {
        debug(error);
        // next(error);

        return res.status(500).json({
            success: false,
            message: "User registration failed.",
        });
    }
};

export const login = async (req, res, next) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: "Email and password are required.",
        });
    }

    try {
        const user = await authDao.getUserByEmail(email);

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                success: false,
                message: "Invalid credentials",
            });
        }

        debug(user);
        const token = jwt.sign(
            // { id: user.id, email: user.email, role: user.role },
            {
                id: user.id,
                email: user.email,
                role: user.role,
                profileId: user.professional?.id || user.recruiter?.id,
                username: user.username,
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d",
            },
        );

        const { password: _pw, ...safeUser } = user;

        return res.status(200).json({
            success: true,
            message: "User authenticated",
            data: {
                token: token,
                // user: safeUser,
                // userId: user.id,
                role: safeUser.role,
                username: safeUser.username,
            },
        });
    } catch (error) {
        debug(error);
        // next(error);

        return res.status(500).json({
            success: false,
            message: "User authentication failed.",
        });
    }
};

export async function getCurrentUser(req, res, next) {
    try {
        const userId = req.user?.id;

        const user = await authDao.getUserById(userId);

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
                role: user.role,
                firstName: profile?.firstName ?? "",
                lastName: profile?.lastName ?? "",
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
}

/*const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" },
); */
