const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(express.json());
app.use(cors());

// Serve static files from the current directory
app.use(express.static(__dirname));

// Default route to load login page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'LOGINPAGE.html'));
});

// MongoDB connection
mongoose.connect('mongodb://localhost:27017/ecommerce')
  .then(() => console.log("Connected to MongoDB Local (ecommerce database)"))
  .catch((err) => console.error("MongoDB Connection Error:\nMake sure MongoDB is running on your machine (localhost:27017)!", err));

// User Schema
const userSchema = new mongoose.Schema({
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: String,
    role: { type: String, default: 'customer' }
});

const User = mongoose.model('User', userSchema);

// Product Schema
const productSchema = new mongoose.Schema({
    name: { type: String, required: true },
    price: { type: Number, required: true },
    image: { type: String, required: true },
    inStock: { type: Boolean, default: true }
});
const Product = mongoose.model('Product', productSchema);

// Order Schema
const orderSchema = new mongoose.Schema({
    email: { type: String, required: true },
    total: { type: Number, required: true },
    items: { type: Array, required: true },
    date: { type: Date, default: Date.now }
});
const Order = mongoose.model('Order', orderSchema);

// Signup Route
app.post('/api/signup', async (req, res) => {
    try {
        const { fullName, email, password, confirmPassword, phone, role } = req.body;
        
        if (password !== confirmPassword) {
            return res.status(400).json({ error: "Passwords do not match." });
        }
        
        let existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ error: "Email is already registered." });
        }
        
        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        
        const newUser = new User({
            fullName,
            email,
            password: hashedPassword,
            phone,
            role
        });
        
        await newUser.save();
        res.status(201).json({ message: "User registered successfully!" });
    } catch (err) {
        console.error("Signup error:", err);
        res.status(500).json({ error: "Server error during registration." });
    }
});

// Login Route
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ error: "Invalid email or password." });
        }
        
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ error: "Invalid email or password." });
        }
        
        res.json({ message: "Login successful!", role: user.role, name: user.fullName, email: user.email, phone: user.phone });
    } catch (err) {
        console.error("Login error:", err);
        res.status(500).json({ error: "Server error during login." });
    }
});

// Get User Profile Route
app.get('/api/user/:email', async (req, res) => {
    try {
        const user = await User.findOne({ email: req.params.email }).select('-password');
        if (!user) {
            return res.status(404).json({ error: "User not found." });
        }
        res.json(user);
    } catch (err) {
        console.error("Profile fetch error:", err);
        res.status(500).json({ error: "Server error fetching profile." });
    }
});

// Get All Users Route
app.get('/api/users', async (req, res) => {
    try {
        const users = await User.find({}).select('-password');
        res.json(users);
    } catch(err) {
        res.status(500).json({ error: "Server error fetching users." });
    }
});

// Get Products Route (Auto-Seeding)
app.get('/api/products', async (req, res) => {
    try {
        let products = await Product.find({});
        if (products.length === 0) {
            console.log("Seeding products...");
            const base = [
                {n:"iPhone 13", p:60000, i:"https://m.media-amazon.com/images/I/61-r9zOKBCL._SX679_.jpg"},
                {n:"Samsung Galaxy S21", p:50000, i:"https://m.media-amazon.com/images/I/21nGAfj+EmL._AC_UY218_.jpg"},
                {n:"OnePlus 11", p:55000, i:"https://m.media-amazon.com/images/I/61amb0CfMGL._SX679_.jpg"},
                {n:"Dell Laptop", p:45000, i:"https://m.media-amazon.com/images/I/611DLBKu8JL._AC_UY327_FMwebp_QL65_.jpg"},
                {n:"HP Laptop", p:48000, i:"https://m.media-amazon.com/images/I/71WkDp--uqL._SX679_.jpg"},
                {n:"Lenovo Laptop", p:42000, i:"https://m.media-amazon.com/images/I/81tmCrtiRgL._AC_UY327_FMwebp_QL65_.jpg"},
                {n:"Sony Headphones", p:3000, i:"https://m.media-amazon.com/images/I/61CGHv6kmWL._SX522_.jpg"},
                {n:"Boat Headphones", p:1500, i:"https://m.media-amazon.com/images/I/61kWB+uzR2L._SX679_.jpg"},
                {n:"JBL Headphones", p:2500, i:"https://m.media-amazon.com/images/I/71dnHOwbEqL._AC_UY327_FMwebp_QL65_.jpg"},
                {n:"Apple Watch", p:30000, i:"https://m.media-amazon.com/images/I/619HKzISOyL._AC_UY327_FMwebp_QL65_.jpg"},
                {n:"Noise Watch", p:2500, i:"https://m.media-amazon.com/images/I/61epn29QG0L._SX679_.jpg"},
                {n:"Canon Camera", p:35000, i:"https://m.media-amazon.com/images/I/81LskAU5h1L._AC_UY327_FMwebp_QL65_.jpg"},
                {n:"Nikon Camera", p:40000, i:"https://m.media-amazon.com/images/I/71iKNJ6rVIL._AC_UY327_FMwebp_QL65_.jpg"},
                {n:"JBL Speaker", p:2500, i:"https://m.media-amazon.com/images/I/71uji1ExbsL._AC_UY327_FMwebp_QL65_.jpg"},
                {n:"Keyboard", p:1200, i:"https://m.media-amazon.com/images/I/61219yxShTL._AC_UY327_FMwebp_QL65_.jpg"},
                {n:"Mouse", p:800, i:"https://m.media-amazon.com/images/I/61LtuGzXeaL._SX679_.jpg"},
                {n:"Tablet", p:18000, i:"https://m.media-amazon.com/images/I/71itRkgi7UL._AC_UY327_FMwebp_QL65_.jpg"},
                {n:"Power Bank", p:1200, i:"https://m.media-amazon.com/images/I/41vBAaU8clL._AC_UY327_FMwebp_QL65_.jpg"}
            ];
            let seed = [];
            base.forEach((item, index) => {
                seed.push({ name: item.n, price: item.p, image: item.i, inStock: (index % 4 !== 0) });
            });
            for(let i=0; i<32; i++){
                let item = base[i % base.length];
                seed.push({ name: item.n + " Model " + (i+1), price: item.p + 500, image: item.i, inStock: (seed.length % 4 !== 0) });
            }
            await Product.insertMany(seed);
            products = await Product.find({});
        }
        res.json(products);
    } catch(err) {
        res.status(500).json({ error: "Server error fetching products." });
    }
});

// Add Product Route
app.post('/api/products', async (req, res) => {
    try {
        const { name, price, image, inStock } = req.body;
        const newProduct = new Product({ name, price, image, inStock });
        await newProduct.save();
        res.status(201).json({ message: "Product added securely!", product: newProduct });
    } catch(err) {
        console.error(err);
        res.status(500).json({ error: "Failed to add product." });
    }
});

// Edit Product Route
app.put('/api/products/:id', async (req, res) => {
    try {
        const { name, price, image, inStock } = req.body;
        await Product.findByIdAndUpdate(req.params.id, { name, price, image, inStock });
        res.json({ message: "Product updated securely!" });
    } catch(err) {
        res.status(500).json({ error: "Failed to update product." });
    }
});

// Delete Product Route
app.delete('/api/products/:id', async (req, res) => {
    try {
        await Product.findByIdAndDelete(req.params.id);
        res.json({ message: "Product deleted securely!" });
    } catch(err) {
        res.status(500).json({ error: "Failed to delete product." });
    }
});

// Submit Order Route
app.post('/api/orders', async (req, res) => {
    try {
        const { email, total, items } = req.body;
        const newOrder = new Order({ email, total, items });
        await newOrder.save();
        res.status(201).json({ message: "Order stored safely." });
    } catch(err) {
        res.status(500).json({ error: "Failed to process order." });
    }
});

// Fetch Customer's Orders
app.get('/api/orders/user/:email', async (req, res) => {
    try {
        const orders = await Order.find({ email: req.params.email }).sort({ date: -1 });
        res.json(orders);
    } catch(err) {
        res.status(500).json({ error: "Server query failure." });
    }
});

// Customer Cancel Order
app.delete('/api/orders/:id', async (req, res) => {
    try {
        await Order.findByIdAndDelete(req.params.id);
        res.json({ message: "Order removed safely." });
    } catch(err) {
        res.status(500).json({ error: "Error canceling transaction." });
    }
});

// Admin Route: All-Time Order Stats
app.get('/api/admin/orders/today', async (req, res) => {
    try {
        const orders = await Order.find({});
        let totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
        let itemsSold = 0;
        orders.forEach(o => o.items.forEach(i => itemsSold += i.qty));
        
        res.json({ ordersPlaced: orders.length, itemsSold, totalRevenue });
    } catch(err) {
        res.status(500).json({ error: "Database reporting error." });
    }
});

// Start Server
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Node Auth and Static server running on http://localhost:${PORT}`);
});
