---
layout: page
permalink: /repositories/
title: repositories
description: Code for my projects on GitHub.
nav: true
nav_order: 3
---

{% if site.data.repositories.github_repos %}

<div class="repositories row row-cols-1 row-cols-md-2">
  {% for item in site.data.repositories.github_repos %}
    {% include repository/repo.liquid repository=item.repo description=item.description language=item.language %}
  {% endfor %}
</div>
{% endif %}

{% for user in site.data.repositories.github_users %}
See all of my repositories at [github.com/{{ user }}](https://github.com/{{ user }}?tab=repositories).
{% endfor %}
