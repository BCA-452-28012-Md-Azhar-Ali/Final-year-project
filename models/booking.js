
const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const bookingSchema = new Schema({
    listing: { 
        type: Schema.Types.ObjectId, 
        ref: "Listing" 
    },
    user: { 
        type: Schema.Types.ObjectId, 
        ref: "User" 
    },
    guestName: {
        type: String,
        required: true,
        trim: true
    },
    checkIn: { 
        type: Date, 
        required: true 
    },
    checkOut: { 
        type: Date, 
        required: true 
    },
    adults: { 
        type: Number, 
        default: 1 
    },
    children: { 
        type: Number, 
        default: 0 
    },
    specialNotes: {
        type: String,
        default: ""
    },
    totalPrice: {
        type: Number,
        required: true
    },
    status: {
        type: String,
        enum: ["Upcoming", "Completed", "Cancelled"],
        default: "Upcoming"
    },
    createdAt: { 
        type: Date, 
        default: Date.now 
    }
});

module.exports = mongoose.model("Booking", bookingSchema);