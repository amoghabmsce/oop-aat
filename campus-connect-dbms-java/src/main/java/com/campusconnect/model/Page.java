package com.campusconnect.model;

import java.util.Collections;
import java.util.List;

/**
 * Generic pagination wrapper.
 * Demonstrates Java Generics and immutable collection views.
 */
public class Page<T> {

    private final List<T> items;
    private final int page;
    private final int size;
    private final long totalItems;

    public Page(List<T> items, int page, int size, long totalItems) {
        this.items = items == null ? List.of() : Collections.unmodifiableList(items);
        this.page = Math.max(1, page);
        this.size = Math.max(1, size);
        this.totalItems = Math.max(0, totalItems);
    }

    public List<T> getItems() {
        return items;
    }

    public int getPage() {
        return page;
    }

    public int getSize() {
        return size;
    }

    public long getTotalItems() {
        return totalItems;
    }

    public int getTotalPages() {
        return (int) Math.ceil((double) totalItems / size);
    }

    public boolean hasNext() {
        return page < getTotalPages();
    }
}
