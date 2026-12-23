"""Shared, deterministic proposals for skills awaiting their first editorial assignment."""

import re
import unicodedata
from collections import Counter, defaultdict


def spelling(text):
    """Unify separator, case and accent variants. C, C++ and C# remain distinct."""
    return re.sub(r"[^a-z0-9+#]", "", unicodedata.normalize("NFKD", text).casefold())


def _values(value):
    if isinstance(value, str):
        value = value.split(",")
    if not isinstance(value, list):
        return []
    return [s.strip() for s in value if isinstance(s, str) and s.strip()]


def _prefixes(skill):
    parts = skill.split("-")
    for stop in range(min(len(parts) - 1, 4), 0, -1):
        yield "-".join(parts[:stop])


def _terms(text):
    return {word for word in re.findall(r"[a-z0-9+#]+", text.lower()) if len(word) >= 3}


class CategoryVocabulary:
    def __init__(self, definitions, assignments=None):
        self.primary = {item["id"] for group in definitions["groups"] for item in group["categories"]}
        primary_labels = {spelling(item["label"]) for group in definitions["groups"]
                          for item in group["categories"]}
        self.names = {}
        self.products = definitions.get("technologies", {})
        aliases = definitions.get("technologyAliases", {})
        if not isinstance(aliases, dict):
            raise ValueError("Technology aliases must be an object")
        for key, label in self.products.items():
            if spelling(label) in primary_labels:
                raise ValueError(f"Technology label duplicates a primary category: {label!r}")
            self._add(key, key)
            self._add(label, key)
        for alias, key in aliases.items():
            if (not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", alias) or len(alias) > 96
                    or not isinstance(key, str) or key not in self.products):
                raise ValueError(f"Unknown technology for alias {alias!r}")
            self._add(alias, key)
        self.families = defaultdict(dict)
        self.terms = defaultdict(Counter)
        self.reviewed = assignments["overrides"] if assignments else {}
        for skill, category in self.reviewed.items():
            tools = tuple(sorted(assignments.get("technologies", {}).get(skill, [])))
            for prefix in _prefixes(skill):
                self.families[prefix][skill] = (category, tools)
            for term in _terms(skill):
                self.terms[term][category] += 1
        # Editorial names and scopes are more specific than a single skill ID.
        for group in definitions["groups"]:
            for entry in group["categories"]:
                key = entry["id"]
                for term in _terms(entry["scope"]):
                    self.terms[term][key] += 2
                for term in _terms(key + " " + entry["label"]):
                    self.terms[term][key] += 5

    def _rank(self, skill, description, tags, hint):
        """Shortlist plausible outcomes for the reviewer. Scores never authorize a write."""
        name = _terms(skill)
        signals = {**dict.fromkeys(_terms(description), 1),
                   **dict.fromkeys(_terms(" ".join(tags)), 2), **dict.fromkeys(name, 3)}
        scores = Counter({hint: 1}) if hint else Counter()
        for term, weight in sorted(signals.items()):
            counts = self.terms.get(term, {}).copy()
            if term in name and skill in self.reviewed:
                counts[self.reviewed[skill]] -= 1
            # Distribute a term's weight among outcomes. Discount one-off matches.
            total = sum(counts.values()) + 2
            for goal, count in counts.items():
                if count:
                    scores[goal] += weight * count / total
        return [goal for goal, score in sorted(scores.items(), key=lambda pair: (-pair[1], pair[0]))
                if score >= 1 or goal == hint][:3]

    def _family(self, skill):
        # A family helps when a new integration or format follows the same naming scheme.
        # Exclude the current ID even if the caller is evaluating a previous assignment.
        for prefix in _prefixes(skill):
            siblings = [row for key, row in self.families.get(prefix, {}).items() if key != skill]
            if len(siblings) >= 3:
                [(common, count)] = Counter(goal for goal, _ in siblings).most_common(1)
                if count / len(siblings) >= 0.9:
                    return common, siblings
                break
        return None, []

    def _add(self, word, key):
        token = spelling(word)
        if not token or self.names.setdefault(token, key) != key:
            raise ValueError(f"Ambiguous technology name or alias: {word!r}")

    def _technologies(self, skill_id, metadata, description, title):
        nested = metadata.get("metadata")
        if not isinstance(nested, dict):
            nested = {}
        explicit = metadata.get("technologies", nested.get("technologies"))
        targets = _values(explicit)
        matched, unknown = set(), set()
        for target in targets:
            product = self.names.get(spelling(target))
            if product:
                matched.add(product)
            else:
                unknown.add(target)

        # A mention in prose alone could be a dependency, alternative or credit.
        # Require a matching tag or skill ID, or a separately declared target.
        keywords = _values(metadata.get("tags", nested.get("tags")))
        tags = {spelling(t) for t in keywords}
        words = re.findall(r"[A-Za-z0-9][A-Za-z0-9+#]*(?:[.-][A-Za-z0-9+#]+)*", description)
        parts = skill_id.split("-")
        anchors = {spelling("-".join(parts[i:i + length]))
                   for i in range(len(parts)) for length in range(1, 5)}
        target_names = tags | anchors
        target_names |= {spelling(self.names[name]) for name in target_names if name in self.names}
        # A standalone title can be the only reference to a new product.
        if (title and len(title) <= 64 and spelling(title) == spelling(skill_id)
                and spelling(title) not in self.names and spelling(title) not in self.primary
                and re.fullmatch(r"[A-Z][a-zA-Z0-9.+#-]*", title)):
            unknown.add(title)
        # File suffixes in a list of supported inputs can also name new formats.
        suffixes = re.findall(r"(?:^|[\s(])\.([a-z0-9]{2,8})\b", description, re.I)
        if len(suffixes) > 1:
            for suffix in suffixes:
                extension = suffix.lower()
                if extension in self.names:
                    matched.add(self.names[extension])
                else:
                    unknown.add("." + extension)
        for i, word in enumerate(words):
            for length in range(1, min(4, len(words) - i) + 1):
                token = spelling(" ".join(words[i:i + length]))
                product = self.names.get(token)
                if not product or (token not in target_names and spelling(product) not in target_names):
                    continue
                # "a manifest" or "the cursor" is not a product reference.
                if length == 1 and token not in tags and (len(token) < 3 or
                        (word.islower() and word != self.products[product])):
                    continue
                matched.add(product)
            # Flag possible new tools. Only a maintainer can add them to the vocabulary.
            if (len(word) >= 3 and word[0].isupper() and spelling(word) in target_names
                    and spelling(word) not in self.names and spelling(word) not in self.primary
                    and (i > 0 or spelling(word) in tags or any(c.isupper() for c in word[1:]))):
                unknown.add(word)
            elif (i and re.search(r"[a-z][A-Z]", word) and spelling(word) not in self.names):
                unknown.add(word)
            elif (len(word) >= 3 and spelling(word) in target_names and spelling(word) not in self.names
                  and i + 1 < len(words) and words[i+1].lower() in {"cli", "sdk", "plugin", "api"}):
                unknown.add(word)
        declared = (isinstance(explicit, list) and len(targets) == len(explicit)
                    and {self.names.get(spelling(t)) for t in targets} == matched)
        return sorted(matched), sorted(unknown), declared, keywords

    def suggest(self, skill_id, parent, metadata, infer, title=""):
        description = metadata.get("description")
        description = description if isinstance(description, str) else ""
        declared = metadata.get("category")
        declared = declared.strip().lower() if isinstance(declared, str) else ""
        folder = parent if parent != "skills" else ""
        technologies, candidates, explicit, tags = self._technologies(skill_id, metadata, description, title)
        unconfirmed = {self.names[spelling(t)] for t in tags if spelling(t) in self.names} - set(technologies)
        predicted = infer(skill_id, metadata.get("name"), description)
        if "blender" in technologies or re.search(r"\b3d (?:models?|mesh|rendering)\b", description, re.I):
            predicted = ("animation" if re.search(r"\banimat(?:e|ing|ion|ions)\b", description, re.I)
                         else "3d-modeling")
        family, siblings = self._family(skill_id)
        hint = next((key for key in (family, declared, folder, predicted) if key in self.primary), None)
        ranked = self._rank(skill_id, description, tags, hint)
        primary = ranked[0] if ranked else None
        review = []
        if not description.strip():
            review.append("Missing description")
        if skill_id.startswith("go-") and "go" not in technologies and predicted == "programming-languages":
            review.append("Confirm that Go is the programming language")
        if primary is None:
            review.append("Choose a primary category")
        if declared and declared not in self.primary:
            review.append("Check the nonstandard category")
        if declared in self.primary and declared != primary:
            review.append(f"Compare the proposed outcome with the declared category {declared}")
        if family and family != primary:
            review.append(f"Compare the proposed outcome with related skills in {family}")
        if predicted in self.primary and primary != predicted:
            review.append(f"Compare the intended outcome with {predicted}")
        # A legacy frontmatter category by itself is not independent outcome evidence.
        consistent = (len(siblings) >= 5 and primary == predicted
                      and all(row == (primary, tuple(technologies)) for row in siblings))
        if primary and not consistent and not (explicit and declared == primary):
            review.append("Confirm the outcome and technology list against the guide")
        if candidates:
            review.append("Check for new technologies or aliases")
        if unconfirmed:
            review.append("Check tools mentioned only in tags")
        return {
            "category": primary,
            "alternatives": ranked[1:],
            "previewCategory": declared or folder or hint or primary or "uncategorized",
            "technologies": technologies,
            "unconfirmedTechnologies": sorted(unconfirmed),
            "possibleTechnologies": candidates,
            "review": review,
        }
