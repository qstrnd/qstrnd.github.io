# frozen_string_literal: true

source "https://rubygems.org"

# One exact version, so the live site and local builds are the same.
# After changing it, check the home page, a post and the search.
gem "jekyll-theme-chirpy", "7.6.0"

group :jekyll_plugins do
  gem "jekyll-redirect-from"
end

group :test do
  gem "html-proofer", "~> 5.0"
  gem 'jekyll-compose', group: [:jekyll_plugins]
end
