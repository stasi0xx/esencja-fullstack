import { GoogleGenAI, Type } from "@google/genai";
import type { BlogPost } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.POST_API_KEY ?? process.env.API_KEY });
const STORAGE_KEY = 'blogPosts';

const blogListSchema = {
    type: Type.ARRAY,
    items: {
        type: Type.OBJECT,
        properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            slug: { type: Type.STRING },
            imageUrl: { type: Type.STRING },
            category: { type: Type.STRING },
        },
        required: ["title", "summary", "slug", "imageUrl", "category"],
    },
};

const getInitialPostsFromGemini = async (): Promise<BlogPost[]> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: "Wygeneruj listę 18 pomysłów na wpisy blogowe o marketingu cyfrowym dla agencji 'Esencja'. Przypisz każdy wpis do jednej z następujących kategorii: 'SEO', 'Media Społecznościowe' lub 'Strategia Treści'. Dla każdego wpisu podaj: tytuł, podsumowanie w jednym zdaniu, slug przyjazny dla URL, losowy adres URL zdjęcia o tematyce biznesowej/biurowej z picsum.photos o wymiarach 800x600 oraz kategorię.",
            config: {
                responseMimeType: "application/json",
                responseSchema: blogListSchema,
            },
        });
        const jsonString = response.text.trim();
        return JSON.parse(jsonString);
    } catch (error) {
        console.error("Błąd podczas pobierania początkowej listy blogów:", error);
        return [];
    }
};

const generatePostContentFromGemini = async (title: string): Promise<string> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Jesteś twórcą treści na bloga agencji marketingowej o nazwie 'Esencja'. Napisz wpis na bloga o długości 700 słów na temat "${title}". Ton powinien być profesjonalny, wnikliwy i praktyczny dla właścicieli firm oraz menedżerów marketingu. Użyj formatowania markdown, w tym podtytułów (H2), pogrubionego tekstu dla podkreślenia i list punktowanych. Nie umieszczaj nagłówka tytułowego w markdown, ponieważ jest on już wyświetlany na stronie.`,
        });
        return response.text;
    } catch (error) {
        console.error("Błąd podczas generowania treści wpisu na bloga:", error);
        return "Wystąpił błąd podczas generowania artykułu. Spróbuj ponownie później.";
    }
};

export const blogService = {
    async init() {
        if (typeof window !== 'undefined' && !localStorage.getItem(STORAGE_KEY)) {
            console.log("Brak postów w localStorage. Generowanie początkowego zestawu...");
            const initialPosts = await getInitialPostsFromGemini();
            if(initialPosts.length > 0) {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(initialPosts));
            }
        }
    },

    getPosts(): BlogPost[] {
        if (typeof window === 'undefined') return [];
        const postsJson = localStorage.getItem(STORAGE_KEY);
        return postsJson ? JSON.parse(postsJson) : [];
    },

    async getPostBySlug(slug: string): Promise<BlogPost | null> {
        const posts = this.getPosts();
        const post = posts.find(p => p.slug === slug);

        if (post && !post.content) {
            console.log(`Generowanie treści dla posta: ${post.title}`);
            const content = await generatePostContentFromGemini(post.title);
            post.content = content;
            this.updatePost(post.slug, post); 
        }

        return post || null;
    },
    
    addPost(post: Omit<BlogPost, 'slug'>) {
        const posts = this.getPosts();
        const newSlug = post.title.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]+/g, '');
        const newPost: BlogPost = { ...post, slug: newSlug };
        
        // Check for duplicate slugs
        if (posts.some(p => p.slug === newPost.slug)) {
            alert('Post o takim tytule (i slugu) już istnieje. Zmień tytuł.');
            return;
        }

        const updatedPosts = [newPost, ...posts];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedPosts));
    },

    updatePost(slug: string, updatedPost: BlogPost) {
        const posts = this.getPosts();
        const postIndex = posts.findIndex(p => p.slug === slug);
        if (postIndex !== -1) {
            posts[postIndex] = updatedPost;
            localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
        }
    },

    deletePost(slug: string) {
        const posts = this.getPosts();
        const updatedPosts = posts.filter(p => p.slug !== slug);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedPosts));
    },
};