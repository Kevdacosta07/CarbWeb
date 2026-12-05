import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
    const baseUrl = 'https://carbweb.ch'

    return {
        rules: {
            userAgent: '*',
            allow: '/',
            disallow: ['/api/', '/badge/', '/admin'],
        },
        sitemap: `${baseUrl}/sitemap.xml`,
        host: baseUrl,
    }
}