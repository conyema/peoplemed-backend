import Debug from "debug";
import * as adminDao from "./admin.dao.js";

const debug = Debug("app:admin");

/**
 * @desc    Get all professionals in bulk with profiles & experiences
 * @route   GET /api/v1/admin/professionals
 * @access  Admin
 */
export const getAllProfessionals = async (req, res) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 20;

        const result = await adminDao.getAllProfessionals({ page, limit });

        return res.status(200).json({
            success: true,
            message: "Professionals retrieved successfully.",
            data: result,
        });
    } catch (error) {
        debug(error);

        return res.status(500).json({
            success: false,
            message: "Failed to get professionals.",
        });
    }
};

/**
 * @desc    Get professional experience for a professional
 * @route   GET /api/v1/admin/professionals/:professionalId/experience
 * @access  Admin
 */
export const getProfessionalExperience = async (req, res) => {
    try {
        const { professionalId } = req.params;

        const experiences =
            await adminDao.getProfessionalExperience(professionalId);

        return res.status(200).json({
            success: true,
            message: "Professional experience retrieved successfully.",
            data: experiences,
        });
    } catch (error) {
        debug(error);

        return res.status(500).json({
            success: false,
            message: "Failed to get professional experience.",
        });
    }
};

/**
 * @desc    Get all jobs in bulk
 * @route   GET /api/v1/admin/jobs
 * @access  Admin
 */
export const getAllJobs = async (req, res) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 20;

        const result = await adminDao.getAllJobs({ page, limit });

        return res.status(200).json({
            success: true,
            message: "Jobs retrieved successfully.",
            data: result,
        });
    } catch (error) {
        debug(error);

        return res.status(500).json({
            success: false,
            message: "Failed to get jobs.",
        });
    }
};
