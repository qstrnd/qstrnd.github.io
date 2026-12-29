# frozen_string_literal: true

# Puts the titles and descriptions of _data/search_tags.yml into the tags of
# the posts. The visible page doesn't change.
require 'cgi'
require 'jekyll-seo-tag'

module SearchTags
  def self.for(site_data, page)
    return unless page['collection'] == 'posts'

    site_data['search_tags']&.fetch(page['slug'], nil)
  end

  # Covers the description, Open Graph, Twitter and JSON-LD.
  module Drop
    def page_title
      search_tags&.fetch('title') || super
    end

    def description
      search_tags&.fetch('description') || super
    end

    private

    def search_tags
      SearchTags.for(@context.registers[:site].data, page)
    end
  end
end

Jekyll::SeoTag::Drop.prepend(SearchTags::Drop)

# Chirpy writes <title> itself.
Jekyll::Hooks.register :posts, :post_render do |post|
  tags = SearchTags.for(post.site.data, post.to_liquid)
  next unless tags

  title = CGI.escapeHTML("#{tags['title']} | #{post.site.config['title']}")
  post.output = post.output.sub(%r!<title>.*?</title>!m) { "<title>#{title}</title>" }
end
