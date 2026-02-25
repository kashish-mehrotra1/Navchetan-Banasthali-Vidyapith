const admin = require('firebase-admin');
const path = require('path');

// Initialize Firebase Admin
const serviceAccount = require(path.join(__dirname, 'serviceAccountKey.json'));

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: 'navchetan-4cca4'
});

const db = admin.firestore();

async function addAdminUser() {
    try {
        console.log('📝 Adding admin user to Firestore...\n');

        const adminData = {
            email: 'mehrotrak05@gmail.com',
            phone: '9343920799',
            is_admin: true,
            admin_role: 'super-admin',
            name: 'Admin User',
            createdAt: new Date(),
            status: 'active'
        };

        // Use email as document ID
        const docId = 'mehrotrak05@gmail.com';

        // Add to Firestore
        await db.collection('users').doc(docId).set(adminData);

        console.log('✅ Admin user added successfully!\n');
        console.log('📊 User Details:');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log(`Email: ${adminData.email}`);
        console.log(`Phone: ${adminData.phone}`);
        console.log(`Role: ${adminData.admin_role}`);
        console.log(`Status: ${adminData.status}`);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        console.log('🔐 You can now login with:');
        console.log(`   Email: ${adminData.email}`);
        console.log(`   Phone: ${adminData.phone}\n`);

        console.log('🌐 Visit: https://navchetan-4cca4.web.app/admin.html');
        console.log('   Enter email or phone to receive OTP\n');

        process.exit(0);
    } catch (error) {
        console.error('❌ Error adding admin user:', error);
        process.exit(1);
    }
}

addAdminUser();
