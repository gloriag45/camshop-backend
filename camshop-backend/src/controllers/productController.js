const Product = require('../models/Product');

async function listProducts(req, res) {
  const { category, search } = req.query;
  const filter = { isActive: true };
  if (category && category !== 'All') filter.category = category;
  if (search) filter.name = { $regex: search, $options: 'i' };

  const products = await Product.find(filter).sort({ createdAt: -1 });
  res.json({ products });
}

async function getProduct(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found.' });
  res.json({ product });
}

async function createProduct(req, res) {
  const { name, description, price, category, image, stock } = req.body;
  if (!name || !price || !category || !image) {
    return res.status(400).json({ message: 'name, price, category, and image are required.' });
  }
  if (!req.user.sellerContact) {
    return res.status(400).json({ message: 'Add a contact number to your seller profile before listing products.' });
  }

  const product = await Product.create({
    name,
    description,
    price,
    category,
    image,
    stock: stock || 1,
    seller: req.user._id,
    sellerName: req.user.name,
    sellerContact: req.user.sellerContact,
  });

  res.status(201).json({ product });
}

async function updateProduct(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found.' });
  if (String(product.seller) !== String(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'You can only edit your own products.' });
  }
  Object.assign(product, req.body);
  await product.save();
  res.json({ product });
}

async function deleteProduct(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found.' });
  if (String(product.seller) !== String(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'You can only delete your own products.' });
  }
  product.isActive = false;
  await product.save();
  res.json({ message: 'Product removed.' });
}

async function myProducts(req, res) {
  const products = await Product.find({ seller: req.user._id, isActive: true }).sort({ createdAt: -1 });
  res.json({ products });
}

module.exports = { listProducts, getProduct, createProduct, updateProduct, deleteProduct, myProducts };
