limport { auth, db } from '../firebase/config';
import { doc, deleteDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { deleteUser } from 'firebase/auth';

/**
 * Permanently delete a user and all their data
 * WARNING: This action cannot be undone!
 */
export const deleteUserData = async (userId, userEmail) => {
  try {
    console.log('=== Starting User Data Deletion ===');
    console.log('User ID:', userId);
    console.log('User Email:', userEmail);

    // Step 1: Delete user document from Firestore
    const userDocRef = doc(db, 'users', userId);
    await deleteDoc(userDocRef);
    console.log('✅ User document deleted from Firestore');

    // Step 2: Delete FCM tokens for this user
    const tokensQuery = query(
      collection(db, 'fcmTokens'),
      where('userAgent', '==', userEmail) // This might need adjustment based on how you store tokens
    );
    const tokenSnapshot = await getDocs(tokensQuery);
    
    for (const tokenDoc of tokenSnapshot.docs) {
      await deleteDoc(tokenDoc.ref);
    }
    console.log('✅ FCM tokens deleted');

    // Step 3: Delete authentication record (if user is currently authenticated)
    if (auth.currentUser && auth.currentUser.uid === userId) {
      await deleteUser(auth.currentUser);
      console.log('✅ Authentication record deleted');
    } else {
      console.log('⚠️ User not currently authenticated - auth record not deleted');
    }

    // Step 4: Delete any other user-related collections
    // Add more collections here as needed
    const collectionsToDelete = [
      'transactions',
      'budgets',
      'categories'
      // Add any other collections that store user data
    ];

    for (const collectionName of collectionsToDelete) {
      const collectionQuery = query(
        collection(db, collectionName),
        where('userId', '==', userId)
      );
      const snapshot = await getDocs(collectionQuery);
      
      for (const doc of snapshot.docs) {
        await deleteDoc(doc.ref);
      }
      console.log(`✅ ${collectionName} deleted for user`);
    }

    console.log('=== User Data Deletion Complete ===');
    return { success: true, message: 'User data permanently deleted' };

  } catch (error) {
    console.error('❌ Error deleting user data:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Get all users (for admin purposes)
 */
export const getAllUsers = async () => {
  try {
    const usersSnapshot = await getDocs(collection(db, 'users'));
    const users = [];
    
    usersSnapshot.forEach(doc => {
      users.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    return { success: true, users };
  } catch (error) {
    console.error('❌ Error getting users:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Delete user by email (easier to use)
 */
export const deleteUserByEmail = async (email) => {
  try {
    // First find the user in Firestore
    const usersQuery = query(
      collection(db, 'users'),
      where('email', '==', email)
    );
    const userSnapshot = await getDocs(usersQuery);
    
    if (userSnapshot.empty) {
      return { success: false, error: 'User not found' };
    }
    
    const userDoc = userSnapshot.docs[0];
    const userId = userDoc.id;
    
    return await deleteUserData(userId, email);
  } catch (error) {
    console.error('❌ Error deleting user by email:', error);
    return { success: false, error: error.message };
  }
};
