import { useEffect, useState } from 'react'
import Search from './Components/Search.jsx'
import Spinner from './Components/Spinner.jsx';
import MovieCard from './Components/MovieCard.jsx';
import { useDebounce } from 'react-use';
import { getTrendingMovies, updateSearchCount } from './Components/appwrite.js';

const API_BASE_URL = 'https://api.themoviedb.org/3';

const API_KEY = 'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIwZTdhZWFmOTI4MDkzMTVmMzljZDZlZWE5MTgxNTI1NSIsIm5iZiI6MTc0MDEwMzg1NS4xNDMwMDAxLCJzdWIiOiI2N2I3ZTBhZjc0MzQyMDBjMjgyMjUxMDUiLCJzY29wZXMiOlsiYXBpX3JlYWQiXSwidmVyc2lvbiI6MX0.O44LR1WY6Z4azCcaD3sEv5IH5vDhktDNws-ga5gNV0M';

// Use Vite env var (do NOT hardcode keys in source).


const isV4Token = typeof API_KEY === 'string' && API_KEY.startsWith('eyJ');

const App = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [movieList, setMovieList] = useState([]);
  const [trendingMovies, setTrendingMovies] = useState([]);
  const [isloading, setIsLoading] = useState(false);
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');


  // Debounce the search term to prevent making too many API requests
  // by waiting for the user to stop typing for 500ms
  useDebounce(() => setDebouncedSearchTerm(searchTerm), 500, [searchTerm]);

  // Load trending movies from Appwrite (kept at component scope so useEffect can call it)
  const loadTrendingMovies = async () => {
    try{
      const movies = await getTrendingMovies();
      // debug: log ids from appwrite results (will appear in browser console)
      console.log('trending movies from appwrite:', movies?.map(m => m.$id));
      setTrendingMovies(movies || []);
    } catch(err){
      console.error('Error fetching trending movies', err);
    }
  }

  const fetchMovies = async (query = '') => {
     if (!API_KEY) {
       setErrorMessage('Missing TMDB API key. Set VITE_TMDB_API_KEY in your .env and restart the dev server.');
       return;
     }

     setIsLoading(true);
     setErrorMessage('');

     try{
       const buildOptions = () => ({
         method: 'GET',
         headers: {
           Accept: 'application/json',
           ...(isV4Token ? { Authorization: `Bearer ${API_KEY}` } : {})
         }
       });

       const baseParams = query ? `query=${encodeURIComponent(query)}` : 'sort_by=popularity.desc';
       const endpoint = isV4Token
         ? `${API_BASE_URL}/${query ? 'search/movie' : 'discover/movie'}?${baseParams}`
         : `${API_BASE_URL}/${query ? 'search/movie' : 'discover/movie'}?${baseParams}&api_key=${API_KEY}`;

       const response = await fetch(endpoint, buildOptions());

       if (!response.ok) {
          throw new Error(`Failed to fetch movies: ${response.status} ${response.statusText}`);
       }
       const data = await response.json();

       // TMDB returns results array — don't check data.Response (that's OMDB)
       if (!data || !Array.isArray(data.results)) {
         setErrorMessage('Unexpected response from TMDB.');
         setMovieList([]);
         return;
       }

       setMovieList(data.results || []);

       if (query && data.results.length > 0) {
         await updateSearchCount(query, data.results[0]);
       }
     } catch (error) {
       console.error(`Error fetching movies: ${error}`);
       setErrorMessage('Error fetching movies. Please try again later.');
     } finally {
       setIsLoading(false);
     }
   }

  useEffect(() => {
    fetchMovies(debouncedSearchTerm);
  }, [debouncedSearchTerm]);

  useEffect(() => {
    loadTrendingMovies();
  }, []);

  return (
   <main>
    <div className="pattern" />
    
    <div className="wrapper">
      <header>
        <img src="./hero.png" alt="Hero Banner" />
        <h1>Find <span className="text-gradient">Movies</span> you'll enjoy without the Hassle</h1>
          
           <Search searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
      </header>

       {trendingMovies.length > 0 && (
        <section className="trending">
          <h2 className="trending">Trending Movies</h2>

          <ul>
            {trendingMovies.map((movie, index) => (
             <li key={movie.$id}>
                <p>{index + 1}</p>
                <img src={movie.poster_url} alt={movie.title} />
              </li>
              ))}
          </ul>
          </section>
        )}

      <section className="all-movies">
        <h2>All Movies</h2>

        {isloading ? (
          <Spinner />
        ) : errorMessage ? (
          <p className="text-red-500">{errorMessage}</p>
        ) : (
          <ul>
            {movieList.map((movie) => (
             <MovieCard key={movie.id}  movie={movie}/>
            ))}
          </ul>
        )}
      </section>
   </div>
   </main> 
  )
}

export default App
