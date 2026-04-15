const mongoose = require('mongoose');
mongoose.connect('mongodb+srv://ankittiwari:Ankit2005@cluster0.vbonwgo.mongodb.net/novapay?appName=Cluster0')
.then(()=> { console.log('Successfully connected to MongoDB Atlas!'); process.exit(0); })
.catch(e=> { console.error('Error connecting:', e.message); process.exit(1); });
