import { GoogleGenAI } from "@google/genai";
import type { BlogPost } from '../types';

// Użyj standardowego klucza API, który zostanie ustawiony na Vercel
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Pamięć podręczna dla postów w celu uniknięcia wielokrotnych pobrań.
// Zostanie wypełniona danymi ze statycznego pliku JSON.
let cachedPosts: BlogPost[] | null = null;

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
    // Pobiera posty ze statycznego pliku JSON i umieszcza je w pamięci podręcznej.
    async getPosts(): Promise<BlogPost[]> {
        if (cachedPosts) {
            return [...cachedPosts]; // Zwróć kopię, aby zapobiec mutacji
        }
        try {
            const response = await fetch('/posts.json');
            if (!response.ok) {
                throw new Error('Odpowiedź sieci nie była poprawna');
            }
            const posts: BlogPost[] = await response.json();
            cachedPosts = posts;
            return [...cachedPosts]; // Zwróć kopię
        } catch (error) {
            console.error("Błąd podczas pobierania postów z posts.json:", error);
            return [];
        }
    },

    async getPostBySlug(slug: string): Promise<BlogPost | null> {
        const posts = await this.getPosts();
        // Post z pamięci podręcznej może jeszcze nie mieć treści
        const postIndex = posts.findIndex(p => p.slug === slug);

        if (postIndex === -1) {
            return null;
        }

        const post = posts[postIndex];

        // Jeśli brakuje treści, wygeneruj ją i zaktualizuj wersję w pamięci podręcznej
        if (post && !post.content) {
            console.log(`Generowanie treści dla posta: ${post.title}`);
            const content = await generatePostContentFromGemini(post.title);
            post.content = content;
            // Zaktualizuj główną pamięć podręczną
            if(cachedPosts) {
               cachedPosts[postIndex] = post;
            }
        }

        return post;
    },
    
    // UWAGA: Poniższe metody modyfikują tylko pamięć podręczną
    // i zmiany zostaną utracone po odświeżeniu strony.
    
    async addPost(post: Omit<BlogPost, 'slug'>) {
        if (!cachedPosts) {
            await this.getPosts();
        }

        const newSlug = post.title.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]+/g, '');
        const newPost: BlogPost = { ...post, slug: newSlug };
        
        if (cachedPosts && cachedPosts.some(p => p.slug === newPost.slug)) {
            alert('Post o takim tytule (i slugu) już istnieje. Zmień tytuł.');
            return;
        }

        cachedPosts?.unshift(newPost);
    },

    async updatePost(slug: string, updatedPost: BlogPost) {
        if (!cachedPosts) {
            await this.getPosts();
        }

        const postIndex = cachedPosts?.findIndex(p => p.slug === slug);
        if (postIndex !== -1 && cachedPosts) {
            cachedPosts[postIndex] = updatedPost;
        }
    },

    async deletePost(slug: string) {
        if (!cachedPosts) {
            await this.getPosts();
        }
        
        if (cachedPosts) {
            cachedPosts = cachedPosts.filter(p => p.slug !== slug);
        }
    },
};
