import mongoose from 'mongoose';

export async function connectDB(): Promise<void> {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/fluidmodel';
  try {
    await mongoose.connect(uri);
    console.log(`✅ MongoDB conectado: ${uri}`);
  } catch (err) {
    console.error('❌ Error conectando a MongoDB:', err);
    process.exit(1);
  }
}
