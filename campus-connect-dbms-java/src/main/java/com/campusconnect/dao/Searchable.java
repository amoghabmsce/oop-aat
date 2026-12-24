package com.campusconnect.dao;

import com.campusconnect.model.Page;

/**
 * Interface for entities that support paginated keyword search.
 * Demonstrates Interface Segregation and Polymorphism.
 *
 * @param <T> the domain entity type
 */
public interface Searchable<T> {

    Page<T> search(String query, int page, int size);
}
