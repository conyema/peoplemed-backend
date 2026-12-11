import prisma from "../../lib/prisma.js";

/* Handle database and external API calls here */

/**
 * Forum Posts
 */
export const getUserById = async (userId) => {
    return prisma.user.findUnique({
        where: { id: userId },
        // include: { professional: true, recruiter: true }
    });
};

export const getPostById = async (postId) => {
    return prisma.post.findUnique({
        where: { id: postId },
    });
};

export const createPost = async (authorId, data) => {
    return prisma.post.create({
        data: {
            authorId,
            ...data,
        },
        include: {
            author: {
                select: {
                    email: true,
                    professional: {
                        select: {
                            firstName: true,
                            lastName: true,
                            specialization: true,
                        },
                    },
                },
            },
        },
    });
};

export const selectAllPosts = async () => {
    return prisma.post.findMany({
        orderBy: { createdAt: "desc" },
        include: {
            author: {
                select: {
                    // id: true,
                    // email: true,
                    role: true,
                    professional: {
                        select: {
                            firstName: true,
                            lastName: true,
                            country: true,
                            city: true,
                            specialization: true,
                        },
                    },
                },
            },
            _count: { select: { comments: true } },
        },
    });
};

/*
export const selectOnePost = async (postId) => {
    return await prisma.post.findUnique({
        where: { id: postId },
        include: {
            author: {
                select: {
                    // id: true,
                    // email: true,
                    role: true,
                    professional: {
                        select: {
                            firstName: true,
                            lastName: true,
                            country: true,
                            city: true,
                            specialization: true,
                        },
                    },
                },
            },
        },
    });
}; */

export const selectOnePost = async (postId) => {
    return prisma.post.findUnique({
        where: {
            id: postId,
        },
        include: {
            author: {
                select: {
                    role: true,
                    professional: {
                        select: {
                            firstName: true,
                            lastName: true,
                            country: true,
                            city: true,
                            specialization: true,
                        },
                    },
                },
            },
            comments: {
                orderBy: {
                    createdAt: "asc",
                },
                include: {
                    author: {
                        select: {
                            role: true,
                            professional: {
                                select: {
                                    firstName: true,
                                    lastName: true,
                                    country: true,
                                    city: true,
                                    specialization: true,
                                },
                            },
                        },
                    },
                },
            },
            _count: {
                select: {
                    comments: true,
                },
            },
        },
    });
};

export const selectPostWithComments = async (postId) => {
    return await prisma.post.findUnique({
        where: { id: postId },
        include: {
            author: {
                select: {
                    // id: true,
                    // email: true,
                    role: true,
                    professional: {
                        select: {
                            firstName: true,
                            lastName: true,
                            country: true,
                            city: true,
                            specialization: true,
                        },
                    },
                },
            },
            comments: {
                orderBy: { createdAt: "asc" },
                include: {
                    author: {
                        select: {
                            // id: true,
                            // email: true,
                            role: true,
                            professional: {
                                select: {
                                    firstName: true,
                                    lastName: true,
                                    country: true,
                                    city: true,
                                    specialization: true,
                                },
                            },
                        },
                    },
                },
            },
        },
    });
};

/**
 * Forum Comments
 */
export const createComment = async (postId, authorId, data) => {
    return prisma.comment.create({
        data: {
            authorId,
            postId,
            ...data,
        },
        include: {
            author: {
                select: {
                    // id: true,
                    // email: true,
                    role: true,
                    professional: {
                        select: {
                            firstName: true,
                            lastName: true,
                            country: true,
                            city: true,
                            specialization: true,
                        },
                    },
                },
            },
        },
    });
};

export const selectComment = async (postId) => {
    return await prisma.comment.findUnique({
        where: { postId },
        include: {
            author: {
                select: {
                    // id: true,
                    // email: true,
                    role: true,
                    professional: {
                        select: {
                            firstName: true,
                            lastName: true,
                            country: true,
                            city: true,
                            specialization: true,
                        },
                    },
                },
            },
        },
    });
};

/**
 * TODO
 * 1. Remove a post
 * 2. Remove a comment
 */
