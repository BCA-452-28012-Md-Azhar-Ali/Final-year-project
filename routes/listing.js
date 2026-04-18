const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn, isOwner, validateListing } = require("../middleware.js");
const listingController = require("../controllers/listing.js");
const multer = require('multer');
const { storage } = require("../cloudConfig.js");
const upload = multer({ storage });

// Models Import
const Listing = require("../models/listing.js"); 
const Booking = require("../models/booking.js");

// 1. INDEX & CREATE ROUTES
router
  .route("/")
  .get(wrapAsync(listingController.index))
  .post(
    isLoggedIn, 
    upload.single('listing[image][url]'), 
    validateListing, 
    wrapAsync(listingController.createListing)
  );


router.get("/search", wrapAsync(listingController.search));


router.get("/new", isLoggedIn, listingController.renderNewForm);


router.post("/:id/book", isLoggedIn, wrapAsync(async (req, res) => {
    let { id } = req.params;
    
    if(!req.body.booking) {
        req.flash("error", "Invalid booking data!");
        return res.redirect(`/listings/${id}`);
    }

  
    let { checkIn, checkOut, adults, children, specialNotes, guestName } = req.body.booking;
 
    if (!guestName || guestName.trim() === "") {
        req.flash("error", "Please provide a primary guest name!");
        return res.redirect(`/listings/${id}`);
    }

    const d1 = new Date(checkIn);
    const d2 = new Date(checkOut);

    // --- LOGIC: CHECK FOR OVERLAPPING BOOKINGS ---
    const existingBooking = await Booking.findOne({
        listing: id,
        status: { $ne: "Cancelled" }, 
        $or: [
            { 
                checkIn: { $lt: d2 }, 
                checkOut: { $gt: d1 } 
            }
        ]
    });

    if (existingBooking) {
        req.flash("error", "Sorry! These dates have already been booked by someone else.");
        return res.redirect(`/listings/${id}`);
    }

    const listing = await Listing.findById(id);
    if(!listing) {
        req.flash("error", "Listing not found!");
        return res.redirect("/listings");
    }

    const diffInTime = d2.getTime() - d1.getTime();
    const diffInDays = Math.ceil(diffInTime / (1000 * 3600 * 24));
    
    if (diffInDays <= 0) {
        req.flash("error", "Check-out date must be after Check-in date!");
        return res.redirect(`/listings/${id}`);
    }

    // --- PRICE BREAKDOWN LOGIC ---
    const roomPrice = diffInDays * listing.price;
    const serviceFee = 200; 
    const gst = Math.round(roomPrice * 0.18); 
    const finalTotalPrice = roomPrice + serviceFee + gst;

    const newBooking = new Booking({
        listing: id,
        user: req.user._id,
        guestName: guestName, // New Field Added
        checkIn: d1,
        checkOut: d2,
        adults: adults || 1,
        children: children || 0,
        specialNotes: specialNotes || "",
        totalPrice: finalTotalPrice,
        status: "Upcoming"
    });

    await newBooking.save();
    req.flash("success", `Booking Confirmed for ${guestName}!`);
    res.redirect("/bookings/history"); 
}));

// 5. SHOW, UPDATE & DELETE ROUTES
router.route("/:id")
  .get(wrapAsync(listingController.showListing))
  .put(
    isLoggedIn, 
    isOwner, 
    upload.single('listing[image][url]'), 
    validateListing, 
    wrapAsync(listingController.updateListing)
  )
  .delete(isLoggedIn, isOwner, wrapAsync(listingController.destroyListing));

// 6. EDIT FORM ROUTE
router.get("/:id/edit", isLoggedIn, isOwner, wrapAsync(listingController.renderEditForm));

// 7. DELETE/CANCEL BOOKING ROUTE
router.delete("/bookings/:bookingId", isLoggedIn, wrapAsync(async (req, res) => {
    let { bookingId } = req.params;
    const booking = await Booking.findById(bookingId);
    
    if (!booking) {
        req.flash("error", "Booking not found!");
        return res.redirect("/bookings/history");
    }

    if (!booking.user.equals(req.user._id)) {
        req.flash("error", "You can only cancel your own booking!");
        return res.redirect("/bookings/history");
    }

    await Booking.findByIdAndDelete(bookingId);
    req.flash("success", "Booking successfully cancelled!");
    res.redirect("/bookings/history");
}));

module.exports = router;