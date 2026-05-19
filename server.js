const mongoose = require('mongoose');
const express = require('express');
const cors = require('cors'); 
const multer = require('multer'); 
const path = require('path');    

const app = express();
const PORT = 4000;

app.use(cors()); 
app.use(express.json());
app.use('/images', express.static(path.join(__dirname, 'images')));

// --- MONGODB CONNECTION ---
const dbURI = "mongodb+srv://essentialhubonlinecom_db_user:Adimihi%407070@cluster0.d7eaexb.mongodb.net/EssentialHub?retryWrites=true&w=majority";

mongoose.connect(dbURI)
  .then(() => console.log("✅ MongoDB Connected Successfully!"))
  .catch((err) => console.log("❌ DB Connection Error:", err));

// --- MULTER SETUP ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => { cb(null, 'images/'); },
    filename: (req, file, cb) => { cb(null, Date.now() + '-' + file.originalname); }
});
const upload = multer({ storage: storage });

// --- SCHEMAS ---
const productSchema = new mongoose.Schema({
    name: String, price: Number, tag: String, images: [String],    
    image: String, fabric: String, description: String  
});
const Product = mongoose.model('Product', productSchema);

const orderSchema = new mongoose.Schema({
    customerName: String,
    customerPhone: String,
    customerEmail: String,
    shippingAddress: Object,
    items: Array,
    totalAmount: String,
    paymentMethod: String, 
    status: { type: String, default: "Pending" }, 
    orderDate: { type: Date, default: Date.now },
    // ✅ Logic for Returns
    returnRequested: { type: Boolean, default: false },
    returnReason: String,
    returnNote: String
});
const Order = mongoose.model('Order', orderSchema);

// --- API ROUTES ---

app.get('/api/products', async (req, res) => {
    try { const products = await Product.find(); res.json(products); } 
    catch (err) { res.status(500).json({ error: "Fail" }); }
});

app.get('/api/products/:id', async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ message: "Not found" });
        res.json(product);
    } catch (err) { res.status(500).json({ message: "Error" }); }
});

app.post('/api/products', upload.array('productImages', 5), async (req, res) => {
    try {
        const imagePaths = req.files.map(file => 'images/' + file.filename);
        const productData = {
            name: req.body.name, price: Number(req.body.price),
            tag: req.body.tag, fabric: req.body.fabric,
            description: req.body.description, images: imagePaths,
            image: imagePaths[0] 
        };
        const newProduct = new Product(productData);
        await newProduct.save();
        res.status(201).json({ message: "Success" });
    } catch (err) { res.status(500).json({ error: "Fail" }); }
});

app.post('/api/orders', async (req, res) => {
    try { const newOrder = new Order(req.body); await newOrder.save(); res.status(201).json({ message: "Success" }); } 
    catch (err) { res.status(500).json({ error: "Fail" }); }
});

app.get('/api/user-orders/:email', async (req, res) => {
    try {
        const orders = await Order.find({ customerEmail: req.params.email }).sort({ orderDate: -1 });
        res.json(orders);
    } catch (err) { res.status(500).json({ error: "Fail" }); }
});

app.get('/api/admin/orders', async (req, res) => {
    try { const orders = await Order.find().sort({ orderDate: -1 }); res.json(orders); } 
    catch (err) { res.status(500).json({ error: "Fail" }); }
});

app.put('/api/orders/:id/status', async (req, res) => {
    try {
        const updatedOrder = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { returnDocument: 'after' });
        res.json({ message: "Status Updated!", order: updatedOrder });
    } catch (err) { res.status(500).json({ error: "Fail" }); }
});

// ✅ Route for Return Requests
app.put('/api/orders/return/:id', async (req, res) => {
    try {
        const { reason, note } = req.body;
        await Order.findByIdAndUpdate(req.params.id, { 
            status: 'Return Requested',
            returnRequested: true,
            returnReason: reason,
            returnNote: note
        });
        res.json({ message: "Success" });
    } catch (err) { res.status(500).json({ error: "Fail" }); }
});

app.delete('/api/products/:id', async (req, res) => {
    try { await Product.findByIdAndDelete(req.params.id); res.json({ message: "Deleted" }); } 
    catch (err) { res.status(500).json({ error: "Fail" }); }
});

app.listen(PORT, () => { console.log(`Server: http://localhost:${PORT}`); });