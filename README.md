# kumar-abhina.github.io

Source of my personal website, live at [kumar-abhina.github.io](https://kumar-abhina.github.io). It covers my robotics projects, publications and CV.

## Where things are

| What              | Where                                                      |
| ----------------- | ---------------------------------------------------------- |
| Home page         | `_pages/about.md`                                          |
| Projects          | `_projects/`, with images and videos in `assets/Projects/` |
| Publications      | `_bibliography/papers.bib`                                 |
| Repositories page | `_data/repositories.yml`                                   |
| CV                | `_data/cv.yml`, and the PDF in `assets/pdf/`               |
| Site settings     | `_config.yml`                                              |

## Run it locally

With Docker:

```bash
docker compose up
```

Then open <http://localhost:8080>.

With Ruby, Python and ImageMagick installed:

```bash
bundle install
pip install jupyter
bundle exec jekyll serve
```

Then open <http://localhost:4000>.

## Publishing

Every push to `main` builds the site with GitHub Actions and publishes it. Pull requests are built but not published.

## Credits

Built with [Jekyll](https://jekyllrb.com/) and the [al-folio](https://github.com/alshedivat/al-folio) theme, under the [MIT License](LICENSE).
