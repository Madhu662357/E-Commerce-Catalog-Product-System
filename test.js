const mongoose = require('mongoose');

mongoose.connect('mongodb://localhost:27017/ecommerce').then(async () => {
    try {
        const users = await mongoose.connection.collection('users').find({}).toArray();
        console.log("ALL USERS:", JSON.stringify(users, null, 2));
    } catch(err) {
        console.log(err);
    }
    process.exit(0);
});
