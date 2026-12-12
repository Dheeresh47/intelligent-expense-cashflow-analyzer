import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01
    },
    type: {
      type: String,
      enum: ["expense", "income"],
      required: true
    },
    category: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      trim: true
    },
    date: {
      type: Date,
      required: true
    }
  },
  { timestamps: true }
);

transactionSchema.index({ userId: 1, date: -1 });

transactionSchema.pre("save", function() {
  this.type = this.type.toLowerCase();
  this.category = this.category.trim();
});

const Transaction = mongoose.model("Transaction", transactionSchema);

export default Transaction;