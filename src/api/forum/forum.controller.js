import Debug from "debug";
import prisma from "../../lib/prisma.js";
import * as forumDao from "./forum.dao.js";
import { success } from "zod";

const debug = Debug("app:forum");

export const getAllPosts = async (req, res) => {
    try {
        const posts = await forumDao.selectAllPosts();

        return res.status(200).json({
            success: true,
            message: "Posts retrieved successfully.",
            data: posts,
        });
    } catch (error) {
        debug(error);

        return res.status(500).json({
            success: false,
            message: "Failed to get all posts.",
        });
    }
};

export const getPost = async (req, res) => {
    const postId = req.params.id;

    try {
        const post = await forumDao.selectPostWithComments(postId);

        if (!post) {
            return res.status(404).json({
                success: false,
                message: "Post not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Post retrieved successfully.",
            data: post,
        });
    } catch (error) {
        debug(error);

        return res.status(500).json({
            success: false,
            message: "Failed to get post.",
        });
    }

    return res.json(post);
};

export const addPost = async (req, res) => {
    try {
        // const { title, content } = req.body;
        const data = req.body;
        const authorId = req.user?.id;

        if (!data.title || !data.content) {
            return res.status(400).json({
                success: false,
                message: "Title and content are required.",
            });
        }

        const newPost = await forumDao.createPost(authorId, data);

        return res.status(201).json({
            success: true,
            message: "Post created successfully.",
            data: newPost,
        });
    } catch (error) {
        debug(error);

        return res.status(500).json({
            success: false,
            message: "Failed to create post.",
        });
    }
};

export const addComment = async (req, res) => {
    const { postId } = req.params;
    const data = req.body;
    const authorId = req.user?.id;

    try {
        const postExists = await forumDao.getPostById(postId);

        if (!postExists) {
            return res.status(404).json({
                success: false,
                message: "Forum post not found.",
            });
        }

        const comment = await forumDao.createComment(postId, authorId, data);

        return res.status(201).json({
            success: true,
            message: "Comment added successfully.",
            data: comment,
        });
    } catch (error) {
        debug(error);

        return res.status(500).json({
            success: false,
            message: "Failed to add comment.",
        });
    }
};

// TODO
/*
export const removePost = async (req, res) => {};
export const removeComment = async (req, res) => {};
*/
