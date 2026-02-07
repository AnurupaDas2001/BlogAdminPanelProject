const mongoose=require('mongoose')
const Schema=mongoose.Schema

const blogSchema=new Schema({

  title: {
    type: String,
    required: true
  },
  author:{
    type:String,
    required:true
  },
  subtitle: {
    type: String,
    required: true
  },
  content: {
    type: String,
    required: true
  },
  image: {
    type: String,
    required: true
  },
    status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected'], // only allow these values
    default: 'Pending'
  }
}, {
  timestamps: true
});

const blogModel = mongoose.model('blog',blogSchema)

module.exports = blogModel