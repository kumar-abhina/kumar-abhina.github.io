---
layout: page
title: Projects
permalink: /projects/
description: Robotics, computer vision and robot learning projects.
nav: true
nav_order: 4
animations: true
---

<div class="project-grid">
{% assign sorted_projects = site.projects | sort: "importance" %}
{% for project in sorted_projects %}
  {% include projects.liquid wide=forloop.first %}
{% endfor %}
</div>
