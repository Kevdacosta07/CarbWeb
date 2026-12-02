'use client';

import { useEffect, useState } from 'react';
import { Icon, isIconName } from '@/app/component/Icon';

export interface NavSection {
    id: string;
    title: string;
    icon: string;
}

export function SectionNav({ sections }: { sections: NavSection[] }) {
    const [activeSection, setActiveSection] = useState(sections[0]?.id ?? '');

    useEffect(() => {
        const handleScroll = () => {
            const scrollPosition = window.scrollY + 150;
            document.querySelectorAll<HTMLElement>('section[id]').forEach((section) => {
                if (scrollPosition >= section.offsetTop && scrollPosition < section.offsetTop + section.offsetHeight) {
                    setActiveSection(section.id);
                }
            });
        };
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const scrollToSection = (id: string) => {
        const element = document.getElementById(id);
        if (!element) return;
        const top = element.getBoundingClientRect().top - document.body.getBoundingClientRect().top - 100;
        window.scrollTo({ top, behavior: 'smooth' });
        setActiveSection(id);
    };

    return (
        <nav aria-label="Sommaire" className="sticky top-32 space-y-1">
            {sections.map((section) => (
                <button
                    key={section.id}
                    type="button"
                    onClick={() => scrollToSection(section.id)}
                    className={`w-full text-left px-4 py-3 rounded-xl transition-all duration-200 flex items-center gap-3 group ${
                        activeSection === section.id
                            ? 'bg-stone-900 dark:bg-white text-white dark:text-stone-900 shadow-lg'
                            : 'hover:bg-stone-100 dark:hover:bg-stone-900 text-stone-500 dark:text-stone-400'
                    }`}
                >
                    <span aria-hidden="true" className={`text-emerald-600 dark:text-emerald-400 transition-transform duration-300 ${activeSection === section.id ? 'scale-110' : 'group-hover:scale-110'}`}>{isIconName(section.icon) && <Icon name={section.icon} className="w-5 h-5" />}</span>
                    <span className="font-medium text-sm">{section.title}</span>
                </button>
            ))}
        </nav>
    );
}
