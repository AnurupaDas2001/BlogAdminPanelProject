
const mongoose = require('mongoose')
const Schema = mongoose.Schema


const UserSchema=new Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true
    },
    phone: {
        type: String,
        required: true
    },
    password: {
        type: String,
        required: true
    },
    role:{
        type:String,
        enum:['admin','user'],
        default:'user'
    }
},
    {
        timestamps: true,
        versionKey: false
    })

    const userModel=mongoose.model('user',UserSchema)  
    
    module.exports={userModel}

    