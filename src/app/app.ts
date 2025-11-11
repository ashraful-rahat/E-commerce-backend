import cors from 'cors';
import express, { Application, Request, Response } from 'express';
import { authRoute } from './route/auth.routes';
import { productRoutes } from './route/product.routes';

const app: Application = express();

// ===== CORS Setup =====
const allowedOrigins = [
  'http://localhost:3000', // Local development
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true); // curl, Postman, mobile apps
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('CORS policy: Not allowed by origin'));
      }
    },
  }),
);

// ===== Middleware =====
app.use(express.json());
app.use('/api/v1/auth', authRoute);
app.use('/api/v1/products', productRoutes);

// ===== Root Route =====
app.get('/', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'success',
    message: 'Welcome E-commerce!',
  });
});

export default app;
