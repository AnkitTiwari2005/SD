require('dotenv').config({ path: __dirname + '/.env' });
console.log('JWT:', process.env.JWT_SECRET);
console.log('URI:', process.env.MONGODB_URI);
