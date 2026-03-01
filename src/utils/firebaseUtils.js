// src/utils/firebaseUtils.js
import { db } from "../firebase";
import {
    collection,
    getDocs,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    setDoc
} from "firebase/firestore";

/**
 * Generic fetch for a collection
 */
export const fetchData = async (collectionName) => {
    try {
        const querySnapshot = await getDocs(collection(db, collectionName));
        const data = [];
        querySnapshot.forEach((doc) => {
            data.push({ id: doc.id, ...doc.data() });
        });
        return data;
    } catch (error) {
        console.error(`Error fetching ${collectionName}: `, error);
        return [];
    }
};

/**
 * Generic add to a collection using setDoc with custom ID
 */
export const addData = async (collectionName, data) => {
    try {
        const id = data.id.toString();
        const docRef = doc(db, collectionName, id);
        await setDoc(docRef, data);
        console.log("Firestore DB:", db);
        return { id, ...data };
    } catch (error) {
        console.error(`Error adding to ${collectionName}: `, error);
        return null;
    }
};

/**
 * Generic update in a collection
 */
export const updateData = async (collectionName, id, data) => {
    try {
        const docRef = doc(db, collectionName, id.toString());
        await updateDoc(docRef, data);
        return true;
    } catch (error) {
        console.error(`Error updating ${collectionName}: `, error);
        return false;
    }
};

/**
 * Generic delete from a collection
 */
export const deleteData = async (collectionName, id) => {
    try {
        const docRef = doc(db, collectionName, id.toString());
        await deleteDoc(docRef);
        return true;
    } catch (error) {
        console.error(`Error deleting from ${collectionName}: `, error);
        return false;
    }
};

/**
 * Archive a finalized timetable session for an entire department
 */
export const archiveTimetable = async (archiveData) => {
    try {
        const archivesRef = collection(db, "archived_timetables");
        const querySnapshot = await getDocs(archivesRef);
        const existing = [];
        querySnapshot.forEach(doc => {
            const data = doc.data();
            if (data.dept === archiveData.dept) {
                existing.push(data);
            }
        });

        const version = existing.length + 1;
        const finalData = {
            ...archiveData,
            version: `v${version}`,
            archivedAt: new Date().toISOString()
        };

        console.log("Final Data: ", finalData);

        const customId = `${archiveData.dept}_SESSION_${version}`;
        console.log("Custom ID: ", customId);
        console.log("final", finalData)
        await setDoc(doc(db, "archived_timetables", customId), finalData);
        console.log("Value: ", val);

        return { id: customId, ...finalData };  
    } catch (error) {
        console.error("Error archiving timetable session: ", error);
        return null;
    }
};

/**
 * Sync entire state to a collection (overwrite)
 */


