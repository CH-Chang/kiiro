package app.kiiro.domain

data class CategoryLink(val id: String, val parentId: String?)

fun withSubcategories(ids: List<String>, categories: List<CategoryLink>): List<String> =
    (ids + categories.filter { it.parentId in ids }.map { it.id }).distinct()

fun RewardCard.includeSubcategories(categories: List<CategoryLink>) = copy(
    rules = rules.map { rule ->
        rule.copy(
            match = rule.match.copy(
                categoryIds = withSubcategories(rule.match.categoryIds, categories),
                excludedCategoryIds = withSubcategories(rule.match.excludedCategoryIds, categories),
            ),
        )
    },
)
