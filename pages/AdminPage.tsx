import React, { useState, useEffect, FormEvent } from 'react';
import { blogService } from '../services/blogService';
import type { BlogPost } from '../types';

const AdminPage = () => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [posts, setPosts] = useState<BlogPost[]>([]);
    const [currentPost, setCurrentPost] = useState<Partial<BlogPost> & { originalSlug?: string }>({});
    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => {
        const password = prompt("Wprowadź hasło administratora:");
        if (password === 'admin123') {
            setIsAuthenticated(true);
            loadPosts();
        } else {
            alert("Nieprawidłowe hasło. Odmowa dostępu.");
        }
    }, []);

    const loadPosts = () => {
        const allPosts = blogService.getPosts();
        setPosts(allPosts);
    };

    const handleEdit = (post: BlogPost) => {
        setCurrentPost({ ...post, originalSlug: post.slug });
        setIsEditing(true);
        window.scrollTo(0, 0);
    };

    const handleDelete = (slug: string) => {
        if (confirm("Czy na pewno chcesz usunąć ten post? Tej operacji nie można cofnąć.")) {
            blogService.deletePost(slug);
            loadPosts();
        }
    };
    
    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setCurrentPost(prev => ({ ...prev, [name]: value }));
    };

    const handleFormSubmit = (e: FormEvent) => {
        e.preventDefault();
        const postData = {
            title: currentPost.title || '',
            summary: currentPost.summary || '',
            category: currentPost.category || 'SEO',
            imageUrl: currentPost.imageUrl || `https://picsum.photos/seed/${Math.random()}/800/600`,
            content: currentPost.content || '',
        };
        
        if (!postData.title || !postData.summary || !postData.category) {
            alert('Proszę wypełnić wszystkie pola: Tytuł, Podsumowanie, Kategoria.');
            return;
        }

        if (isEditing && currentPost.originalSlug) {
            const updatedPost: BlogPost = {
                ...postData,
                slug: currentPost.slug || currentPost.originalSlug,
            };
            blogService.updatePost(currentPost.originalSlug, updatedPost);
        } else {
             const newPostData = {
                title: currentPost.title || '',
                summary: currentPost.summary || '',
                category: currentPost.category || 'SEO',
                imageUrl: currentPost.imageUrl || `https://picsum.photos/seed/${Math.random()}/800/600`,
             };
            blogService.addPost(newPostData);
        }

        resetForm();
        loadPosts();
    };

    const resetForm = () => {
        setCurrentPost({});
        setIsEditing(false);
    };

    if (!isAuthenticated) {
        return <div className="container mx-auto px-6 py-16 text-center text-red-500"><h1>Odmowa Dostępu</h1></div>;
    }

    return (
        <div className="container mx-auto px-6 py-16">
            <h1 className="text-4xl font-bold mb-8 text-center dark:text-white">Panel Administratora</h1>
            
            <div className="max-w-2xl mx-auto bg-white dark:bg-gray-800 p-8 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 mb-12">
                <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">{isEditing ? 'Edytuj Post' : 'Dodaj Nowy Post'}</h2>
                <form onSubmit={handleFormSubmit} className="space-y-6">
                    <div>
                        <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Tytuł</label>
                        <input type="text" name="title" id="title" value={currentPost.title || ''} onChange={handleFormChange} required className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white p-2" />
                    </div>
                     <div>
                        <label htmlFor="summary" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Podsumowanie</label>
                        <textarea name="summary" id="summary" value={currentPost.summary || ''} onChange={handleFormChange} required rows={3} className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white p-2"></textarea>
                    </div>
                    <div>
                        <label htmlFor="category" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Kategoria</label>
                        <select name="category" id="category" value={currentPost.category || 'SEO'} onChange={handleFormChange} className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white p-2">
                            <option>SEO</option>
                            <option>Strategia Treści</option>
                            <option>Media Społecznościowe</option>
                        </select>
                    </div>
                     <div>
                        <label htmlFor="imageUrl" className="block text-sm font-medium text-gray-700 dark:text-gray-300">URL Obrazka (opcjonalnie)</label>
                        <input type="text" name="imageUrl" id="imageUrl" value={currentPost.imageUrl || ''} onChange={handleFormChange} className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white p-2" />
                    </div>
                    {isEditing && (
                        <div>
                            <label htmlFor="content" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Treść (Markdown, opcjonalnie)</label>
                             <textarea name="content" id="content" value={currentPost.content || ''} onChange={handleFormChange} rows={10} className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white p-2"></textarea>
                             <p className="text-xs text-gray-500 mt-1">Uwaga: Jeśli pozostawisz to pole puste, treść zostanie automatycznie wygenerowana przy pierwszym wyświetleniu posta.</p>
                        </div>
                    )}
                    <div className="flex items-center justify-end space-x-4">
                        {isEditing && <button type="button" onClick={resetForm} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-600 border border-transparent rounded-md hover:bg-gray-200 dark:hover:bg-gray-500">Anuluj Edycję</button>}
                        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-gray-800 dark:bg-gray-200 dark:text-gray-900 border border-transparent rounded-md shadow-sm hover:bg-gray-900 dark:hover:bg-white">{isEditing ? 'Zapisz Zmiany' : 'Dodaj Post'}</button>
                    </div>
                </form>
            </div>

            <div className="bg-white dark:bg-gray-800 p-8 rounded-lg shadow-md border border-gray-200 dark:border-gray-700">
                 <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">Istniejące Posty ({posts.length})</h2>
                 <div className="space-y-4">
                    {posts.map(post => (
                        <div key={post.slug} className="p-4 border dark:border-gray-600 rounded-md flex justify-between items-center bg-gray-50 dark:bg-gray-700/50">
                            <div>
                                <h3 className="font-bold text-lg text-gray-900 dark:text-white">{post.title}</h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400">/{post.slug}</p>
                            </div>
                            <div className="flex space-x-2">
                                <button onClick={() => handleEdit(post)} className="px-3 py-1 text-sm font-medium text-blue-700 bg-blue-100 dark:bg-blue-900 dark:text-blue-200 rounded-md hover:bg-blue-200 dark:hover:bg-blue-800">Edytuj</button>
                                <button onClick={() => handleDelete(post.slug)} className="px-3 py-1 text-sm font-medium text-red-700 bg-red-100 dark:bg-red-900 dark:text-red-200 rounded-md hover:bg-red-200 dark:hover:bg-red-800">Usuń</button>
                            </div>
                        </div>
                    ))}
                 </div>
            </div>
        </div>
    );
};

export default AdminPage;
