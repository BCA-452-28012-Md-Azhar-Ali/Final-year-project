
const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn } = require("../middleware.js");
const Booking = require("../models/booking.js");
const User = require("../models/user.js");
const { Parser } = require("json2csv");


const isAdmin = (req, res, next) => {
    if (req.user && req.user.username === 'admin') { 
        return next();
    }
    req.flash("error", "Only Admin can access this page!");
    res.redirect("/listings");
};


router.get("/dashboard", isLoggedIn, isAdmin, wrapAsync(async (req, res) => {
    const totalBookings = await Booking.countDocuments();
    const totalUsers = await User.countDocuments();
    const allBookings = await Booking.find({})
        .populate("listing")
        .populate("user")
        .sort({ createdAt: -1 }); 

    res.render("admin/dashboard.ejs", { totalBookings, totalUsers, allBookings });
}));

router.get("/report/download", isLoggedIn, isAdmin, wrapAsync(async (req, res) => {
    const allBookings = await Booking.find({}).populate("listing").populate("user");

const fields = [
    { label: "Guest Name", value: "guestName" },
    { label: "Listing Property", value: "listing.title" },
    { 
        label: "Check-In", 
        value: (row) => new Date(row.checkIn).toLocaleDateString() 
    },
    { 
        label: "Check-Out", 
        value: (row) => new Date(row.checkOut).toLocaleDateString() 
    },
    { label: "Total Amount (INR)", value: "totalPrice" },
    { label: "Booked By (Username)", value: "user.username" }
];
    const json2csvParser = new Parser({ fields });
    const csv = json2csvParser.parse(allBookings);

   
    res.header('Content-Type', 'text/csv');
    res.attachment(`WanderLust_Report_${new Date().toLocaleDateString()}.csv`);
    res.send(csv);
}));

module.exports = router;