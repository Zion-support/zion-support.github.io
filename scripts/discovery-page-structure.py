"""Extract the public Discovery page contract using the standard HTML parser."""

import json
import sys
from html.parser import HTMLParser


class DiscoveryPage(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.languages = []
        self.headings = []
        self.links = []
        self.forms = []
        self.visible = []
        self.heading = None
        self.form = None
        self.button = None
        self.ignored = []

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "template"):
            self.ignored.append(tag)
        if self.ignored:
            return
        values = dict(attrs)
        if tag == "html":
            self.languages.append((values.get("lang") or "").lower())
        elif tag == "link":
            self.links.append(values)
        elif tag == "h1":
            self.heading = []
            self.headings.append(self.heading)
        elif tag == "form" and values.get("id") == "dq":
            self.form = {"method": values.get("method", "").lower(), "actions": []}
            self.forms.append(self.form)
        elif tag == "button" and self.form is not None and values.get("type", "").lower() == "submit":
            self.button = []
            self.form["actions"].append(self.button)

    def handle_endtag(self, tag):
        if self.ignored:
            if self.ignored[-1] == tag:
                self.ignored.pop()
            return
        if tag == "h1":
            self.heading = None
        elif tag == "form":
            self.form = self.button = None
        elif tag == "button":
            self.button = None

    def handle_data(self, data):
        if self.ignored:
            return
        self.visible.append(data)
        for capture in (self.heading, self.button):
            if capture is not None:
                capture.append(data)


page = DiscoveryPage()
page.feed(sys.stdin.read())
page.close()
for form in page.forms:
    form["actions"] = [" ".join("".join(parts).split()) for parts in form["actions"]]
json.dump({
    "languages": page.languages,
    "headings": ["".join(parts) for parts in page.headings],
    "links": page.links,
    "forms": page.forms,
    "commercial": "commercial@ziontechgroup.com" in "".join(page.visible).lower(),
}, sys.stdout)
