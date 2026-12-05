import React, {type ComponentProps} from 'react';
import OriginalPage from '@theme-original/BlogPostPage';
import {ReadingPageContext} from '@site/src/components/reading/ReadingPageContext';
export default function BlogPostPage(props: ComponentProps<typeof OriginalPage>) {
  const {frontMatter} = props.content.metadata;
  const outline = {
    toc: frontMatter.hide_table_of_contents ? [] : props.content.toc,
    minHeadingLevel: frontMatter.toc_min_heading_level,
    maxHeadingLevel: frontMatter.toc_max_heading_level,
  };
  return <ReadingPageContext.Provider value={outline}><OriginalPage {...props}/></ReadingPageContext.Provider>;
}
