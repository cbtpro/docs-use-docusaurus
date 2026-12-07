import React, {useContext} from 'react';
import clsx from 'clsx';
import '@site/src/css/blog-prose.css';
import OriginalContent from '@theme-original/BlogPostItem/Content';
import type {Props} from '@theme/BlogPostItem/Content';
import {ReadingPageContext} from '@site/src/components/reading/ReadingPageContext';
import ArticleReading from '@site/src/components/reading/ArticleReading';
export default function BlogPostContent(props: Props) {
  const outline = useContext(ReadingPageContext);
  const content = <OriginalContent {...props} className={clsx(props.className, 'blog-prose')}/>;
  return outline ? <ArticleReading outline={outline}>{content}</ArticleReading> : content;
}
