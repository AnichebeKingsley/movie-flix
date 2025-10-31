import { Client, Databases, ID, Query } from 'appwrite'

const PROJECT_ID = import.meta.env.VITE_APPWRITE_PROJECT_ID;
const DATABASE_ID = import.meta.env.VITE_APPWRITE_DATABASE_ID;
const COLLECTION_ID = import.meta.env.VITE_APPWRITE_COLLECTION_ID;

// Debug: show env vars at module load
console.log('appwrite env:', { PROJECT_ID, DATABASE_ID, COLLECTION_ID });

// Validate env before creating client
if (!PROJECT_ID || !DATABASE_ID || !COLLECTION_ID) {
  console.warn(
    'Missing Appwrite env vars. Make sure .env contains VITE_APPWRITE_PROJECT_ID, VITE_APPWRITE_DATABASE_ID, VITE_APPWRITE_COLLECTION_ID and restart the dev server.'
  );
}

// Initialize client only if PROJECT_ID is present (still safe to import)
const client = new Client()
  .setEndpoint('https://fra.cloud.appwrite.io/v1')
  .setProject(PROJECT_ID || '');

const database = new Databases(client);

export const updateSearchCount = async (searchTerm, movie) => {
  console.log('updateSearchCount called', { searchTerm, movieId: movie?.id });

  if (!PROJECT_ID || !DATABASE_ID || !COLLECTION_ID) {
    console.warn('Skipping updateSearchCount due to missing Appwrite env vars.');
    return { ok: false, reason: 'missing_env' };
  }

  try {
    const result = await database.listDocuments(DATABASE_ID, COLLECTION_ID, [
      Query.equal('searchTerm', searchTerm),
      Query.limit(1)
    ]);

    console.log('updateSearchCount - listDocuments result:', result);

    if (result.documents && result.documents.length > 0) {
      const doc = result.documents[0];
      const updated = await database.updateDocument(DATABASE_ID, COLLECTION_ID, doc.$id, {
        count: (doc.count || 0) + 1,
      });
      console.log('updateSearchCount - updated doc:', updated);
      return { ok: true, doc: updated };
    } else {
      const created = await database.createDocument(DATABASE_ID, COLLECTION_ID, ID.unique(), {
        searchTerm,
        count: 1,
        movie_id: movie.id,
        poster_url: movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : null,
      });
      console.log('updateSearchCount - created doc:', created);
      return { ok: true, doc: created };
    }
  } catch (error) {
    console.error('updateSearchCount error:', error);
    // Return structured failure so caller can inspect
    return { ok: false, reason: error?.message || error };
  }
}

export const getTrendingMovies = async () => {
  console.log('getTrendingMovies called');

  if (!PROJECT_ID || !DATABASE_ID || !COLLECTION_ID) {
    console.warn('Skipping getTrendingMovies due to missing Appwrite env vars.');
    return [];
  }

  try {
    const result = await database.listDocuments(DATABASE_ID, COLLECTION_ID, [
      Query.orderDesc('count'),
      Query.limit(5)
    ]);

    console.log('getTrendingMovies result:', result);
    return result.documents || [];
  } catch (error) {
    console.error('getTrendingMovies error:', error);
    // Return empty array on error so callers don't get undefined
    return [];
  }
}