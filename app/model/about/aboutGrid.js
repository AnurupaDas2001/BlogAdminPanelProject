const mongoose = require("mongoose");

const aboutGridSchema = new mongoose.Schema({
    gridTitle: {
        type: String,
         required: true
    },
    gridSubtitle: {
        type: String
    },
    gridContent: {
        type: String
    }
}, {
    timestamps: true
});

const AboutGridModel = mongoose.model("aboutGrid", aboutGridSchema);
module.exports = AboutGridModel