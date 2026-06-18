const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { notify } = require('../services/notificationService');

async function getCart(req, res) {
  let cart = await Cart.findOne({ buyer: req.user._id }).populate('items.product');
  if (!cart) cart = await Cart.create({ buyer: req.user._id, items: [] });
  res.json({ cart });
}

async function addToCart(req, res) {
  const { productId, qty = 1 } = req.body;
  const product = await Product.findById(productId);
  if (!product || !product.isActive) return res.status(404).json({ message: 'Product not found.' });

  let cart = await Cart.findOne({ buyer: req.user._id });
  if (!cart) cart = await Cart.create({ buyer: req.user._id, items: [] });

  const existing = cart.items.find((i) => String(i.product) === String(productId));
  if (existing) {
    existing.qty += qty;
  } else {
    cart.items.push({ product: productId, qty, priceAtAdd: product.price });
  }
  await cart.save();

  // Notify the seller, per spec: sellers get notified when their product is added to a cart
  await notify(
    product.seller,
    'cart_add',
    `${req.user.name} added "${product.name}" to their cart`,
    { relatedProduct: product._id }
  );

  const populated = await cart.populate('items.product');
  res.json({ cart: populated });
}

async function updateCartItem(req, res) {
  const { productId } = req.params;
  const { qty } = req.body;
  const cart = await Cart.findOne({ buyer: req.user._id });
  if (!cart) return res.status(404).json({ message: 'Cart not found.' });

  if (qty <= 0) {
    cart.items = cart.items.filter((i) => String(i.product) !== String(productId));
  } else {
    const item = cart.items.find((i) => String(i.product) === String(productId));
    if (!item) return res.status(404).json({ message: 'Item not in cart.' });
    item.qty = qty;
  }
  await cart.save();
  const populated = await cart.populate('items.product');
  res.json({ cart: populated });
}

async function clearCart(req, res) {
  await Cart.findOneAndUpdate({ buyer: req.user._id }, { items: [] });
  res.json({ message: 'Cart cleared.' });
}

module.exports = { getCart, addToCart, updateCartItem, clearCart };
