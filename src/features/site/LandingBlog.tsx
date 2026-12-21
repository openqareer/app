import React from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import { BLOG_POSTS, blogPath } from '../../../shared/blog';

const LANDING_BLOG_POSTS = 3;

/** The newest published posts, linked straight to their pages (B888). */
export function latestBlogPosts(count = LANDING_BLOG_POSTS) {
  return [...BLOG_POSTS].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, count);
}

export function LandingBlog() {
  return (
    <section className="scr sh0 blog" id="blog" aria-labelledby="blog-heading">
      <div className="wrap">
        <div className="sh">
          <div>
            <span className="label">Блог</span>
            <h2 id="blog-heading">Статьи о поиске работы</h2>
          </div>
          <p>
            <a className="link" href="/blog">
              Все статьи <ArrowRight className="ic" aria-hidden="true" />
            </a>
          </p>
        </div>
        <div className="b3">
          {latestBlogPosts().map((post) => (
            <a href={blogPath(post.slug)} key={post.slug}>
              <b>{post.h1}</b>
              <p>{post.description}</p>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
