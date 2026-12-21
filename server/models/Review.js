import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true,
        },

        order: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order",
            required: true,
        },

        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5,
        },

        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100,
        },

        comment: {
            type: String,
            required: true,
            trim: true,
            maxlength: 2000,
        },

        images: [
            {
                type: String,
            },
        ],

        isVerifiedPurchase: {
            type: Boolean,
            default: true,
        },

        status: {
            type: String,
            enum: ["Pending", "Approved", "Rejected"],
            default: "Pending",
        },

        moderatedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true
    }
);

reviewSchema.index({ user: 1, product: 1 }, { unique: true });

reviewSchema.index({ product: 1, status: 1, createdAt: -1 });

const Review = mongoose.model("Review", reviewSchema);

export default Review;